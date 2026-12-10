import { serviceName, type ServiceId } from "@/lib/journey";
import { after, NextResponse } from "next/server";
import { z } from "zod";
import { apiRoute } from "@/lib/api-route";
import { getSettings } from "@/lib/env";
import { getDatabase, type Database } from "@/lib/db";
import { ubParts } from "@/lib/availability";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { formatDay, formatMoment } from "@/lib/format";
import { currencyFractionDigits, majorToMinor } from "@/lib/money";
import { notifyClient, notifyStaff, processOutbox, sendOfferEmail } from "@/lib/notifications";
import { channelAdapters } from "@/lib/notification-channels";
import {
  applyDispatcherAction, createRevisionDraft, discardDraft, expireDueQuotes, finalizeRevision, hashToken,
} from "@/lib/quote-workflow";

export const runtime = "nodejs";

const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("review"), id: z.string().trim().min(5).max(60), note: z.string().trim().max(500).default("") }),
  z.object({ action: z.literal("close"), id: z.string().trim().min(5).max(60), note: z.string().trim().max(500).default("") }),
  z.object({
    action: z.literal("confirm"),
    id: z.string().trim().min(5).max(60),
    aircraftId: z.string().trim().regex(/^[a-z0-9-]{2,80}$/).optional(),
    // A group of 9 to 16 people flies in both helicopters (8 seats each).
    secondAircraftId: z.string().trim().regex(/^[a-z0-9-]{2,80}$/).optional(),
    operationalApproval: z.literal(true),
    note: z.string().trim().min(10).max(500),
    // The time the flight holds its helicopter (Ulaanbaatar time), checked against the schedule (lib/availability.ts).
    startTime: z.string().regex(/^[0-9]{2}:[0-9]{2}$/).optional(),
    endDate: z.string().regex(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/).optional(),
    endTime: z.string().regex(/^[0-9]{2}:[0-9]{2}$/).optional(),
  }),
]);

// The landing point staff link to a request on the Coordinates screen (client brief 10.2); lat and lng null removes it.
const coordinatesSchema = z.object({
  action: z.literal("coordinates"),
  id: z.string().trim().min(5).max(60),
  lat: z.number().min(-90).max(90).nullable(),
  lng: z.number().min(-180).max(180).nullable(),
  label: z.string().trim().max(120).default(""),
}).refine((data) => (data.lat === null) === (data.lng === null));

const quoteSchema = z.object({
  id: z.string().trim().min(5).max(60),
  amount: z.string().trim().regex(/^\d{1,12}(?:\.\d{1,4})?$/),
  currency: z.string().trim().regex(/^[A-Z]{3}$/),
  terms: z.string().trim().min(4).max(3000),
  expiresAt: z.string().datetime({ offset: true }),
});

type QuoteRow = {
  service: ServiceId; extras: string[];
  id: string; locale: string; name: string; phone: string; email: string;
  organization: string; origin: string; destination: string; round_trip: number;
  flight_date: string; flight_time: string; passengers: number; notes: string;
  status: string; assigned_aircraft_id: string | null; second_aircraft_id: string | null; operational_approved_by: string | null;
  operational_approved_at: string | null; created_at: string; updated_at: string;
};

type PublishedPriceRow = {
  id: string; label_mn: string; label_en: string; amount_minor: number; currency: string;
  destination_id: string | null; destination_mn: string | null; destination_en: string | null;
};

/** The requests shown in the admin. Revisions and history are loaded for exactly these, never cut off separately. */
const LISTED_QUOTES = "SELECT id FROM quotes ORDER BY created_at DESC LIMIT 250";

export const GET = apiRoute("admin-quotes-list", async (request: Request) => {
  const authorization = await requireAdmin(request, ["dispatcher"]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  await expireDueQuotes(db);
  // Opening the admin also retries any alert that could not be delivered earlier.
  after(async () => { await processOutbox(db, await getSettings()).catch((error) => console.error("[notification] Retry run failed.", error)); });

  const [quotes, revisions, history, aircraft, publishedPrices] = await Promise.all([
    db.prepare(
      `SELECT id, locale, name, phone, email, organization, origin, destination,
        round_trip, flight_date, flight_time, passengers, notes, service, extras, status,
        assigned_aircraft_id, second_aircraft_id, operational_approved_by, operational_approved_at,
        landing_lat, landing_lng, landing_label, departure, stops,
        created_at, updated_at
      FROM quotes ORDER BY created_at DESC LIMIT 250`,
    ).all<QuoteRow>(),
    db.prepare(
      `SELECT id, quote_id, revision, amount_minor, currency, terms, expires_at, status, sent_at, responded_at
       FROM quote_revisions WHERE quote_id IN (${LISTED_QUOTES}) ORDER BY quote_id, revision DESC`,
    ).all(),
    db.prepare(
      `SELECT id, quote_id, from_status, to_status, actor, note, created_at
       FROM quote_status_history WHERE quote_id IN (${LISTED_QUOTES}) ORDER BY id DESC`,
    ).all(),
    db.prepare(
      "SELECT id, name, seats FROM aircraft WHERE is_published = 1 AND is_placeholder = 0 AND specifications_verified = 1 ORDER BY order_index, name",
    ).all<{ id: string; name: string; seats: number | null }>(),
    db.prepare(
      `SELECT p.id, p.label_mn, p.label_en, p.amount_minor, p.currency, p.destination_id,
        d.name_mn AS destination_mn, d.name_en AS destination_en
       FROM pricing_items p LEFT JOIN destinations d ON d.id = p.destination_id
       WHERE p.is_published = 1 ORDER BY p.order_index, p.label_en`,
    ).all<PublishedPriceRow>(),
  ]);
  return NextResponse.json({
    ok: true,
    items: quotes.results,
    revisions: revisions.results,
    history: history.results,
    aircraft: aircraft.results,
    publishedPrices: publishedPrices.results,
    // Whether offer emails can go out at all, so the request page can say so before staff press Send (no secrets, a yes/no).
    emailReady: await getSettings().then((env) => channelAdapters().email.configured(env)).catch(() => false),
  }, { headers: privateHeaders });
});

export const POST = apiRoute("admin-quotes-offer", async (request: Request) => {
  const authorization = await requireAdmin(request, ["dispatcher"]);
  if (isAdminResponse(authorization)) return authorization;
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }
  const parsed = quoteSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Invalid quote details." }, { status: 400 });

  const env = await getSettings();
  const publicSiteUrl = env.PUBLIC_SITE_URL;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503 });
  if (!env.RESEND_API_KEY || !env.QUOTE_FROM_EMAIL || !publicSiteUrl) {
    return NextResponse.json({ ok: false, error: "Quote email and PUBLIC_SITE_URL must be configured." }, { status: 503 });
  }
  let baseUrl: URL;
  try {
    baseUrl = new URL(publicSiteUrl);
  } catch {
    return NextResponse.json({ ok: false, error: "PUBLIC_SITE_URL is invalid." }, { status: 503 });
  }
  if (process.env.NODE_ENV === "production" && baseUrl.protocol !== "https:") {
    return NextResponse.json({ ok: false, error: "PUBLIC_SITE_URL must use HTTPS in production." }, { status: 503 });
  }

  const data = parsed.data;
  const expiresAt = new Date(data.expiresAt);
  if (expiresAt <= new Date()) {
    return NextResponse.json({ ok: false, error: "The quote expiry must be in the future." }, { status: 400 });
  }
  let digits: number;
  try {
    digits = currencyFractionDigits(data.currency);
  } catch {
    return NextResponse.json({ ok: false, error: "Use a valid ISO 4217 currency code." }, { status: 400 });
  }
  let amountMinor: number;
  try {
    amountMinor = majorToMinor(data.amount, data.currency);
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Invalid quote amount." }, { status: 400 });
  }
  if (!Number.isSafeInteger(amountMinor) || amountMinor < 1) {
    return NextResponse.json({ ok: false, error: "Quote amount is outside the supported range." }, { status: 400 });
  }

  // Step 1: save the price as a draft with the next revision number (the request is locked meanwhile).
  const token = crypto.randomUUID() + crypto.randomUUID();
  const draft = await createRevisionDraft(db, {
    quoteId: data.id, amountMinor, currency: data.currency, terms: data.terms, expiresAt,
    tokenHash: await hashToken(token), actor: authorization.email,
  });
  if (draft.kind === "not_found") return NextResponse.json({ ok: false, error: "Quote request not found." }, { status: 404 });
  if (draft.kind === "no_email") return NextResponse.json({ ok: false, error: "This client did not provide an email address." }, { status: 400 });
  if (draft.kind === "not_open") return NextResponse.json({ ok: false, error: "This request can no longer receive a quote." }, { status: 409 });
  const { quote, revision, revisionId } = draft;

  // Step 2: email the offer. The private link travels only in this email; it is never stored.
  const decisionUrl = new URL(`/${quote.locale}/quote/response`, baseUrl);
  decisionUrl.hash = token;
  const mn = quote.locale === "mn";
  const amount = new Intl.NumberFormat(mn ? "mn-MN" : "en-US", { style: "currency", currency: data.currency })
    .format(amountMinor / (10 ** digits));
  const offeredService = serviceName(quote.locale, quote.service);
  const flight = quote.service === "charter";
  const when = `${formatDay(quote.flight_date, quote.locale)}${quote.flight_time ? ` · ${quote.flight_time}` : ""}`;
  const validUntil = formatMoment(expiresAt, quote.locale);
  const message = mn
    ? `Сайн байна уу, ${quote.name}.\n\n${offeredService}\n${quote.origin} → ${quote.destination}${quote.round_trip ? " (буцах нислэгтэй)" : ""}\nОгноо: ${when}\n${flight ? "Зорчигч" : "Зочин / оролцогч"}: ${quote.passengers}\nҮнийн санал: ${amount}\nХүчинтэй хугацаа: ${validUntil}\n\nНөхцөл: ${data.terms}\n\nҮнийн саналыг зөвшөөрөх эсвэл татгалзах: ${decisionUrl}`
    : `Hello ${quote.name},\n\n${offeredService}\n${quote.origin} → ${quote.destination}${quote.round_trip ? " (return)" : ""}\nDate: ${when}\n${flight ? "Passengers" : "Guests / participants"}: ${quote.passengers}\nQuote: ${amount}\nValid until: ${validUntil}\n\nTerms: ${data.terms}\n\nReview this quote and approve or decline: ${decisionUrl}\n\n${flight ? "Client approval does not confirm the flight; operations must still approve aircraft, crew and conditions." : "Client approval does not confirm the booking; the service team must still confirm scope and availability."}`;
  const delivery = await sendOfferEmail(db, env, {
    quoteId: data.id, to: quote.email, body: message,
    subject: mn ? `Үйлчилгээний үнийн санал ${quote.id} · R${revision}` : `Service quote ${quote.id} · R${revision}`,
  });
  if (!delivery.ok) {
    // Nobody has seen this revision: remove it so the request is exactly as it was.
    await discardDraft(db, revisionId);
    return NextResponse.json({ ok: false, error: "The offer email could not be delivered, so nothing was sent to the client. Please try again." }, { status: 502 });
  }

  // Step 3: make it the one open offer, unless the request changed while the email was being sent.
  const finalized = await finalizeRevision(db, { quoteId: data.id, revisionId, revision, actor: authorization.email });
  if (finalized.kind === "request_changed") {
    console.error(`[admin] Offer ${revisionId} was emailed but the request changed to "${finalized.status}" meanwhile; its link is disabled.`);
    return NextResponse.json({
      ok: false,
      error: "The request changed while the offer was being sent (the client answered the previous offer, or it was closed). The link in the new email has been disabled. Refresh the request before contacting the client.",
    }, { status: 409 });
  }
  return NextResponse.json({ ok: true, revision });
});

const notAllowedMessage = {
  review: "Only newly received requests can enter review.",
  confirm: "Only a client-approved quote can be confirmed.",
  close: "This request is already closed or completed.",
} as const;

export const PATCH = apiRoute("admin-quotes-action", async (request: Request) => {
  const authorization = await requireAdmin(request, ["dispatcher"]);
  if (isAdminResponse(authorization)) return authorization;
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }
  if (typeof raw === "object" && raw !== null && (raw as { action?: unknown }).action === "coordinates") {
    const point = coordinatesSchema.safeParse(raw);
    if (!point.success) return NextResponse.json({ ok: false, error: "Check the coordinates." }, { status: 400 });
    const pointDb = await getDatabase();
    if (!pointDb) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503 });
    const { id, lat, lng, label } = point.data;
    const round = (value: number | null) => (value === null ? null : Math.round(value * 1e5) / 1e5);
    const saved = await pointDb.transaction(async (tx) => {
      const row = await tx.prepare("UPDATE quotes SET landing_lat = ?, landing_lng = ?, landing_label = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? RETURNING id")
        .bind(round(lat), round(lng), lat === null ? null : label || null, id).first<{ id: string }>();
      if (!row) return false;
      await tx.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'quote_landing_point', 'quote', ?, ?)")
        .bind(authorization.email, id, lat === null ? "removed" : `${round(lat)}, ${round(lng)}${label ? ` (${label})` : ""}`).run();
      return true;
    });
    if (!saved) return NextResponse.json({ ok: false, error: "Quote request not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  }
  const parsed = actionSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Invalid quote workflow action." }, { status: 400 });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503 });
  const action = parsed.data;

  const outcome = await applyDispatcherAction(db, action, authorization.email);
  if (outcome.kind === "not_found") return NextResponse.json({ ok: false, error: "Quote request not found." }, { status: 404 });
  if (outcome.kind === "not_allowed") {
    const error = action.action === "close" && outcome.from === "confirmed"
      ? "A confirmed booking cannot be closed here."
      : notAllowedMessage[action.action];
    return NextResponse.json({ ok: false, error }, { status: 409 });
  }
  if (outcome.kind === "aircraft_required") return NextResponse.json({ ok: false, error: "A verified aircraft is required for a flight." }, { status: 400 });
  if (outcome.kind === "second_aircraft_required") return NextResponse.json({ ok: false, error: "This group has more than 8 people, so it needs both helicopters. Choose the second helicopter." }, { status: 400 });
  if (outcome.kind === "aircraft_unsuitable") return NextResponse.json({ ok: false, error: "Select an aircraft with verified specifications and sufficient seats." }, { status: 400 });
  if (outcome.kind === "schedule_invalid") return NextResponse.json({ ok: false, error: "The booked time must end after it starts." }, { status: 400 });
  if (outcome.kind === "schedule_conflict") {
    // Name what is in the way, in Ulaanbaatar time, so the dispatcher can choose another helicopter or time.
    const when = (value: string) => { const at = ubParts(value); return `${at.day} ${at.time}`; };
    const list = outcome.conflicts.map((item) => `${item.kind === "booking" ? `flight ${item.id}` : item.kind === "maintenance" ? "maintenance" : "block"} ${when(item.startsAt)}–${when(item.endsAt)}`).join("; ");
    return NextResponse.json({ ok: false, error: `This helicopter is already booked or blocked at that time: ${list}. Choose another helicopter or time.`, conflicts: outcome.conflicts }, { status: 409 });
  }

  // The change is saved. Messages are queued with retry and cannot undo it.
  let notificationPending = false;
  if (action.action === "confirm") {
    notificationPending = true;
    try {
      const { quote } = outcome;
      const env = await getSettings();
      const aircraftName = outcome.secondAircraftId
        ? `${await dispatchAircraftName(outcome.aircraftId, db)} + ${await dispatchAircraftName(outcome.secondAircraftId, db)}`
        : await dispatchAircraftName(outcome.aircraftId, db);
      const isFlight = quote.service === "charter";
      const label = serviceName(quote.locale, quote.service);
      const day = formatDay(quote.flight_date, quote.locale);
      const clientText = isFlight ? (quote.locale === "mn"
        ? `Сайн байна уу, ${quote.name}. ${quote.origin} → ${quote.destination} чиглэлийн ${day} өдрийн нислэгийг үйл ажиллагааны баг баталгаажууллаа. Нисэх цаг: ${quote.flight_time || "диспетчертэй тохиролцоно"}. Онгоц: ${aircraftName}.`
        : `Hello ${quote.name}, your flight ${quote.origin} → ${quote.destination} on ${day} has been confirmed by operations. Departure time: ${quote.flight_time || "to be coordinated with dispatch"}. Assigned aircraft: ${aircraftName}.`)
        : (quote.locale === "mn" ? `Сайн байна уу, ${quote.name}. ${day} өдрийн ${label} үйлчилгээг баг баталгаажууллаа. Байршил: ${quote.origin}. Төслийн товч: ${quote.destination}. Дэлгэрэнгүйг хариуцсан багтай тохиролцоно уу.` : `Hello ${quote.name}, your ${label} service on ${day} has been confirmed. Location: ${quote.origin}. Brief: ${quote.destination}. Please coordinate the remaining details with our team.`);
      const client = await notifyClient(db, env, {
        event: "flight_confirmed", quoteId: action.id, to: quote.email, body: clientText,
        subject: quote.locale === "mn" ? `Захиалга баталгаажлаа · ${quote.id}` : `Booking confirmed · ${quote.id}`,
      });
      const staff = await notifyStaff(db, env, "flight_confirmed", {
        quoteId: action.id, service: label, actor: authorization.email, aircraft: isFlight ? aircraftName : undefined,
        route: `${quote.origin} → ${quote.destination}`, date: quote.flight_date, time: quote.flight_time, name: quote.name,
      });
      notificationPending = client.sent === 0 || staff.sent === 0;
    } catch (error) {
      console.error(`[admin] Could not queue confirmation messages for ${action.id}.`, error);
    }
  }
  return NextResponse.json({ ok: true, status: outcome.status, notificationPending });
});

async function dispatchAircraftName(id: string | null, db: Database) {
  if (!id) return "not recorded";
  const result = await db.prepare("SELECT name FROM aircraft WHERE id = ?").bind(id).first<{ name: string }>();
  return result?.name ?? id;
}
