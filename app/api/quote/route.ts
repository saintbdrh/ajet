import { after, NextResponse } from "next/server";
import { z } from "zod";
import { extraIds, journeyCopy, requestServiceIds, serviceName } from "@/lib/journey";
import { apiRoute } from "@/lib/api-route";
import { getSettings } from "@/lib/env";
import { clientIp, rateLimited } from "@/lib/rate-limit";
import { getDatabase } from "@/lib/db";
import { notifyStaff, processOutbox } from "@/lib/notifications";
import { createPlannedLegs } from "@/lib/flight-stats";

export const runtime = "nodejs";

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ulaanbaatar" });
const schema = z.object({
  idempotencyKey: z.string().uuid(),
  locale: z.enum(["mn", "en"]),
  service: z.enum(requestServiceIds).default("charter"),
  // Bonus add-ons (see extraIds in lib/journey.ts): at most one of each.
  extras: z.array(z.enum(extraIds)).max(4).default([]).transform((items) => [...new Set(items)].sort()),
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^[0-9+()\-\s]{6,30}$/),
  email: z.union([z.literal(""), z.string().trim().email().max(120)]).optional(),
  org: z.string().trim().max(120).optional(),
  from: z.string().trim().min(2).max(120),
  to: z.string().trim().min(2).max(120),
  roundTrip: z.boolean().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value && value >= today();
  }),
  time: z.union([z.literal(""), z.string().regex(/^\d{2}:\d{2}$/)]).optional(),
  pax: z.coerce.number().int().min(1).max(500),
  notes: z.string().trim().max(1000).optional(),
  token: z.string().max(2048).optional(),
}).refine((data) => data.service !== "charter" || data.pax <= 20, { path: ["pax"], message: "Please discuss larger flight groups with operations." }).refine((data) => data.service !== "charter" || data.from.toLocaleLowerCase() !== data.to.toLocaleLowerCase(), {
  path: ["to"],
  message: "Departure and destination must be different.",
}).transform((data) => ({ ...data, extras: data.extras.filter((id) => id !== data.service), roundTrip: data.service === "charter" ? data.roundTrip : false }));


async function verifyTurnstile(token: string | undefined, ip: string, secret?: string): Promise<boolean | null> {
  if (!secret) return process.env.NODE_ENV === "production" ? null : true;
  if (!token) return false;
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(5000),
    });
    return ((await response.json()) as { success?: boolean }).success === true;
  } catch {
    return false;
  }
}

export const POST = apiRoute("quote-request", async (request: Request) => {
  // 5 requests per 10 minutes per visitor, shared across all app instances.
  const ip = clientIp(request, await getSettings());
  if (await rateLimited(await getDatabase().catch(() => null), "quote", ip, 5, 600)) {
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }
  if (Number(request.headers.get("content-length") ?? 0) > 16_384) {
    return NextResponse.json({ ok: false, error: "request_too_large" }, { status: 413 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "bad_json" }, { status: 400 });
  }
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
  const serviceDescription = serviceName(d.locale, d.service);
  const extraDescription = d.extras.filter((id) => id !== d.service).map((id) => journeyCopy[d.locale][id]).join(", ");
  const combinedNote = [`Service: ${serviceDescription}`, extraDescription && `Additional services: ${extraDescription}`, d.notes ?? ""].filter(Boolean).join("\n");
  const requestHash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify({
      locale: d.locale, service: d.service, extras: d.extras, name: d.name, phone: d.phone, email: d.email ?? "", org: d.org ?? "",
      from: d.from, to: d.to, roundTrip: d.roundTrip ?? false, date: d.date,
      time: d.time ?? "", pax: d.pax, notes: d.notes ?? "",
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
      const legs = d.service === "charter"
        ? await createPlannedLegs(db, d.from, d.to, Boolean(d.roundTrip))
        : [];
      await db.transaction(async (tx) => {
        await tx.prepare("SELECT set_config('app.staff_role', 'system', true), set_config('app.actor_email', 'system', true)").run();
        await tx.prepare(
          `INSERT INTO quotes (
            id, idempotency_key, request_hash, locale, name, phone, email, organization,
            origin, destination, round_trip, flight_date, flight_time, passengers, notes, service, extras
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?::jsonb)`,
        ).bind(
          quoteId, d.idempotencyKey, requestHash, d.locale, d.name, d.phone, d.email ?? "",
          d.org ?? "", d.from, d.to, d.roundTrip ? 1 : 0, d.date, d.time ?? "", d.pax, note, d.service, JSON.stringify(d.extras),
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
      service: serviceDescription, route: `${d.from} -> ${d.to}${d.service === "charter" && d.roundTrip ? " (round trip)" : ""}`,
      date: d.date, time: d.time || undefined, passengers: d.pax, notes: combinedNote, requestLocale: d.locale,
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
