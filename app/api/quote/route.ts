import { after, NextResponse } from "next/server";
import { z } from "zod";
import { extraIds, journeyCopy, requestServiceIds, serviceName } from "@/lib/journey";
import { apiRoute } from "@/lib/api-route";
import { getSettings } from "@/lib/env";
import { clientIp, rateLimited } from "@/lib/rate-limit";
import { getDatabase } from "@/lib/db";
import { notifyStaff, processOutbox } from "@/lib/notifications";
import { createPlannedLegs } from "@/lib/flight-stats";
import { readJson, verifyTurnstile } from "@/lib/intake";
import { administrativePlace, helicoptersNeeded, isDepartureTime, MAX_PASSENGERS, MAX_STOPS, placeKey, routeLine, routeNames, type FlightLocation } from "@/lib/flight-locations";
import { unavailableDays } from "@/lib/availability";
import type { Locale } from "@/lib/i18n";

export const runtime = "nodejs";

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ulaanbaatar" });
const isDay = (value: string) => {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
};
// A departure or destination as the booking form sends it (lib/flight-locations.ts). Administrative names are rebuilt from the
// codes below, so only custom places keep text the visitor typed.
const placeSchema = z.object({
  id: z.string().trim().min(1).max(64),
  type: z.enum(["administrative", "custom"]),
  provinceCode: z.string().trim().max(64).optional(),
  soumCode: z.string().trim().max(96).optional(),
  locationName: z.string().trim().max(120).optional().default(""),
  region: z.string().trim().max(80).optional(),
  landing: z.string().trim().max(300).optional(),
  notes: z.string().trim().max(300).optional(),
  // A custom place chosen on the map (components/MapPicker): its point, kept with the request for the team.
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});
type PlaceInput = z.infer<typeof placeSchema>;
const plain = (value: string | undefined) => (value ?? "").replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();
function checkedPlace(raw: PlaceInput, locale: Locale): FlightLocation | null {
  const notes = plain(raw.notes) || undefined;
  if (raw.type === "administrative") {
    const place = raw.provinceCode ? administrativePlace(raw.id, raw.provinceCode, raw.soumCode || undefined, locale) : null;
    return place ? { ...place, notes } : null;
  }
  const name = plain(raw.locationName);
  if (name.length < 2) return null;
  const point = raw.lat !== undefined && raw.lng !== undefined ? { lat: Math.round(raw.lat * 1e5) / 1e5, lng: Math.round(raw.lng * 1e5) / 1e5 } : {};
  return { id: raw.id, type: "custom", locationName: name, region: plain(raw.region) || undefined, landing: plain(raw.landing) || undefined, notes, ...point };
}
const schema = z.object({
  idempotencyKey: z.string().uuid(),
  locale: z.enum(["mn", "en"]),
  service: z.enum(requestServiceIds).default("charter"),
  // Bonus add-ons (see extraIds in lib/journey.ts): at most one of each.
  extras: z.array(z.enum(extraIds)).max(5).default([]).transform((items) => [...new Set(items)].sort()),
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^[0-9+()\-\s]{6,30}$/),
  email: z.union([z.literal(""), z.string().trim().email().max(120)]).optional(),
  org: z.string().trim().max(120).optional(),
  // The older forms send one origin and one destination as text; the booking form sends `departure` and ordered `stops` instead.
  from: z.string().trim().min(2).max(120).optional(),
  to: z.string().trim().min(2).max(120).optional(),
  departure: placeSchema.optional(),
  stops: z.array(placeSchema).min(1).max(MAX_STOPS).optional(),
  roundTrip: z.boolean().optional(),
  tripType: z.enum(["one-way", "round-trip"]).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => isDay(value) && value >= today()),
  returnDate: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(isDay)]).optional(),
  // Departures from 05:00 to 19:00 only (lib/flight-locations.ts DEPARTURE_TIMES); night flights are not taken.
  time: z.union([z.literal(""), z.string().regex(/^\d{2}:\d{2}$/).refine(isDepartureTime)]).optional(),
  // Domestic (inside Mongolia) or international (Russia, China, Kazakhstan). Older forms send nothing: domestic.
  scope: z.enum(["domestic", "international"]).optional().default("domestic"),
  pax: z.coerce.number().int().min(1).max(500),
  notes: z.string().trim().max(1000).optional(),
  token: z.string().max(2048).optional(),
}).refine((data) => data.service !== "charter" || data.pax <= MAX_PASSENGERS, { path: ["pax"], message: "Please discuss larger flight groups with operations." })
  // Either the structured route (charter only) or the older from/to text.
  .refine((data) => (data.departure && data.stops ? data.service === "charter" : !data.departure && !data.stops && !!data.from && !!data.to), { path: ["stops"] })
  .refine((data) => !data.from || !data.to || data.service !== "charter" || data.from.toLocaleLowerCase() !== data.to.toLocaleLowerCase(), {
    path: ["to"],
    message: "Departure and destination must be different.",
  })
  // The booking form allows up to the cabin's seats; larger groups talk to operations.
  .refine((data) => !data.stops || data.pax <= MAX_PASSENGERS, { path: ["pax"] })
  .transform((data) => {
    const roundTrip = data.service === "charter" ? (data.tripType ? data.tripType === "round-trip" : data.roundTrip) : false;
    return { ...data, extras: data.extras.filter((id) => id !== data.service), roundTrip, returnDate: roundTrip && data.returnDate ? data.returnDate : "" };
  })
  .refine((data) => !data.returnDate || data.returnDate >= data.date, { path: ["returnDate"], message: "The return cannot be before the departure." });


export const POST = apiRoute("quote-request", async (request: Request) => {
  // 5 requests per 10 minutes per visitor, shared across all app instances.
  const ip = clientIp(request, await getSettings());
  if (await rateLimited(await getDatabase().catch(() => null), "quote", ip, 5, 600)) {
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }
  const body = await readJson(request, 16_384);
  if ("error" in body) {
    return body.error === "too_large"
      ? NextResponse.json({ ok: false, error: "request_too_large" }, { status: 413 })
      : NextResponse.json({ ok: false, error: "bad_json" }, { status: 400 });
  }
  const raw = body.value;
  if (typeof raw === "object" && raw !== null && "website" in raw &&
    typeof raw.website === "string" && raw.website.length > 0) {
    return NextResponse.json({ ok: true, id: "Q-0" });
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
  const env = await getSettings();
  const captcha = await verifyTurnstile(
    parsed.data.token,
    ip,
    env.TURNSTILE_SECRET_KEY,
    new URL(request.url).hostname,
  );
  if (captcha === null) {
    console.error("[quote] Turnstile is required in production but is not configured.");
    return NextResponse.json({ ok: false, error: "protection_not_configured" }, { status: 503 });
  }
  if (!captcha) return NextResponse.json({ ok: false, error: "captcha" }, { status: 400 });

  const db = await getDatabase();
  if (!db) {
    console.error("[quote] Database is unavailable; refusing to accept an unpersisted request.");
    return NextResponse.json({ ok: false, error: "persistence_unavailable" }, { status: 503 });
  }

  const d = parsed.data;

  // A day without enough free helicopters for the group (one for up to 8 people, both for 9 to 16) cannot be requested; the
  // calendars grey it out too.
  if (d.service === "charter" && (await unavailableDays(db, d.date, d.date, helicoptersNeeded(d.pax))).includes(d.date)) {
    return NextResponse.json({ ok: false, error: "date_unavailable" }, { status: 409 });
  }

  // The structured route: every place checked against the list (or kept as a custom place), the stops in the order sent, never
  // the same place twice in a row and never back at the departure as the first stop. The round-trip return is derived, not stored.
  let departure: FlightLocation | null = null;
  let stops: FlightLocation[] = [];
  if (d.departure && d.stops) {
    departure = checkedPlace(d.departure, d.locale);
    const checked = d.stops.map((stop) => checkedPlace(stop, d.locale));
    if (!departure || checked.some((stop) => !stop)) return NextResponse.json({ ok: false, error: "invalid_location" }, { status: 400 });
    stops = checked as FlightLocation[];
    const ids = new Set([departure.id, ...stops.map((stop) => stop.id)]);
    const keys = [departure, ...stops].map(placeKey);
    if (ids.size !== stops.length + 1 || keys.some((key, index) => index > 0 && key === keys[index - 1])) {
      return NextResponse.json({ ok: false, error: "invalid_route" }, { status: 400 });
    }
  }
  const from = departure ? departure.locationName : d.from ?? "";
  const to = departure ? stops.map((stop) => stop.locationName).join(" → ") : d.to ?? "";
  const route = departure ? routeLine(departure, stops, Boolean(d.roundTrip)) : `${from} -> ${to}${d.service === "charter" && d.roundTrip ? " (round trip)" : ""}`;
  // Custom places carry what the visitor wrote about them; the team reads it with the request.
  const placeNotes = departure ? [departure, ...stops].filter((place) => place.type === "custom" || place.notes).map((place) =>
    [place.locationName, place.region && `(${place.region})`, place.lat !== undefined && place.lng !== undefined && `[${place.lat}, ${place.lng}]`, place.landing && `— ${place.landing}`, place.notes && `· ${place.notes}`].filter(Boolean).join(" ")) : [];

  const serviceDescription = serviceName(d.locale, d.service);
  const extraDescription = d.extras.filter((id) => id !== d.service).map((id) => journeyCopy[d.locale][id]).join(", ");
  const combinedNote = [
    `Service: ${serviceDescription}`, d.service === "charter" && `Flight: ${d.scope === "international" ? "International" : "Domestic"}`,
    extraDescription && `Additional services: ${extraDescription}`, d.time && `Departure time: ${d.time}`,
    departure && `Route: ${route}`, d.returnDate && `Return date: ${d.returnDate}`,
    placeNotes.length > 0 && `Places: ${placeNotes.join("; ")}`, d.notes ?? "",
  ].filter(Boolean).join("\n").slice(0, 4000);
  const requestHash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify({
      locale: d.locale, service: d.service, extras: d.extras, name: d.name, phone: d.phone, email: d.email ?? "", org: d.org ?? "",
      from, to, roundTrip: d.roundTrip ?? false, date: d.date, returnDate: d.returnDate,
      departure, stops, time: d.time ?? "", pax: d.pax, notes: d.notes ?? "",
    })),
  ).then((buffer) => Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, "0")).join(""));

  let quoteId: string;
  const existing = await db.prepare(
    "SELECT id, request_hash FROM quotes WHERE idempotency_key = ?",
  ).bind(d.idempotencyKey).first<{ id: string; request_hash: string | null }>();
  if (existing) {
    if (existing.request_hash !== requestHash) {
      return NextResponse.json({ ok: false, error: "idempotency_conflict" }, { status: 409 });
    }
    quoteId = existing.id;
  } else {
    quoteId = `Q-${d.date.replaceAll("-", "")}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const note = combinedNote;
    try {
      // One planned leg per hop, in flight order (the distance is filled where both ends are known places).
      const hops = departure ? routeNames(departure, stops, Boolean(d.roundTrip)) : [];
      const legs = d.service !== "charter" ? []
        : departure
          ? (await Promise.all(hops.slice(1).map((name, index) => createPlannedLegs(db, hops[index], name, false))))
            .map(([leg], index) => ({ ...leg, legOrder: index + 1 }))
          : await createPlannedLegs(db, from, to, Boolean(d.roundTrip));
      await db.transaction(async (tx) => {
        await tx.prepare("SELECT set_config('app.staff_role', 'system', true), set_config('app.actor_email', 'system', true)").run();
        await tx.prepare(
          `INSERT INTO quotes (
            id, idempotency_key, request_hash, locale, name, phone, email, organization,
            origin, destination, round_trip, flight_date, flight_time, passengers, notes, service, extras,
            departure, stops, return_date
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?::jsonb, ?::jsonb, ?::jsonb, ?)`,
        ).bind(
          quoteId, d.idempotencyKey, requestHash, d.locale, d.name, d.phone, d.email ?? "",
          d.org ?? "", from, to, d.roundTrip ? 1 : 0, d.date, d.time ?? "", d.pax, note, d.service, JSON.stringify(d.extras),
          departure ? JSON.stringify(departure) : null, JSON.stringify(stops), d.returnDate || null,
        ).run();
        await tx.prepare(
          "INSERT INTO quote_status_history (quote_id, from_status, to_status, actor, note) VALUES (?, NULL, 'requested', 'client', 'Request received.')",
        ).bind(quoteId).run();
        for (const leg of legs) {
          await tx.prepare(
            `INSERT INTO flight_legs (id, quote_id, leg_order, origin, destination, planned_km)
             VALUES (?, ?, ?, ?, ?, ?)`,
          ).bind(leg.id, quoteId, leg.legOrder, leg.origin, leg.destination, leg.plannedKm).run();
        }
      });
    } catch (error) {
      // A concurrent submit with the same idempotency key may have won the insert.
      const duplicate = await db.prepare(
        "SELECT id, request_hash FROM quotes WHERE idempotency_key = ?",
      ).bind(d.idempotencyKey).first<{ id: string; request_hash: string | null }>();
      if (!duplicate || duplicate.request_hash !== requestHash) {
        console.error("[quote] Could not persist flight request.", error);
        return NextResponse.json({ ok: false, error: "persistence_failed" }, { status: 503 });
      }
      quoteId = duplicate.id;
    }
  }

  // The request is saved. From here on nothing may lose or block it: the team alert is queued with
  // retry (lib/notifications.ts), and submitting the same request again never sends it twice.
  after(async () => { await processOutbox(db, env).catch((error) => console.error("[notification] Retry run failed.", error)); });
  let alert: Awaited<ReturnType<typeof notifyStaff>> | null = null;
  try {
    alert = await notifyStaff(db, env, "request_received", {
      quoteId, name: d.name, phone: d.phone, email: d.email || undefined, organization: d.org || undefined,
      service: serviceDescription, route, date: d.date, returnDate: d.returnDate || undefined,
      time: d.time || undefined, passengers: d.pax, notes: combinedNote, requestLocale: d.locale,
    });
  } catch (error) {
    console.error(`[quote] ${quoteId} is stored, but its team alert could not be queued.`, error);
  }
  if (alert && !alert.configured) {
    // A set-up problem, not a delivery problem: nobody would ever be told. Say so instead of pretending.
    console.error(`[quote] ${quoteId} is stored, but no dispatcher notification channel is configured.`);
    return NextResponse.json({ ok: false, id: quoteId, error: "notification_not_configured" }, { status: 503 });
  }
  if (!alert || alert.sent === 0) {
    console.error(`[quote] ${quoteId} is stored; the team alert has not been delivered yet and will be retried.`);
  }
  return NextResponse.json({ ok: true, id: quoteId });
});
