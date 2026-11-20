import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { getDatabase } from "@/lib/db";
import { createPlannedLegs } from "@/lib/flight-stats";
import { requestServiceIds, serviceName } from "@/lib/journey";

// A request a dispatcher takes by phone (or in person) and enters in the admin. It is stored exactly like one sent from the
// website, so it follows the same workflow; the history says who entered it. No anti-spam check: only signed-in staff get here.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

const schema = z.object({
  locale: z.enum(["mn", "en"]),
  service: z.enum(requestServiceIds).default("charter"),
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^[0-9+()\-\s]{6,30}$/),
  email: z.union([z.literal(""), z.string().trim().email().max(120)]).default(""),
  org: z.string().trim().max(120).default(""),
  from: z.string().trim().min(2).max(120),
  to: z.string().trim().min(2).max(120),
  roundTrip: z.boolean().default(false),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
  }),
  time: z.union([z.literal(""), z.string().regex(/^\d{2}:\d{2}$/)]).default(""),
  pax: z.coerce.number().int().min(1).max(500),
  notes: z.string().trim().max(1000).default(""),
}).refine((data) => data.service !== "charter" || data.pax <= 20, { path: ["pax"], message: "A charter flight takes at most 20 passengers." })
  .refine((data) => data.service !== "charter" || data.from.toLocaleLowerCase() !== data.to.toLocaleLowerCase(), { path: ["to"], message: "Departure and destination must be different." });

export const POST = apiRoute("admin-quote-manual", async (request: Request) => {
  const authorization = await requireAdmin(request, ["dispatcher"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check the request details." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });

  const d = parsed.data;
  const id = `Q-${d.date.replaceAll("-", "")}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  // Same shape as a website request; who entered it is in the status history ("Entered by staff") and the audit log.
  const note = [`Service: ${serviceName(d.locale, d.service)}`, d.notes].filter(Boolean).join("\n");
  const roundTrip = d.service === "charter" && d.roundTrip;
  const legs = d.service === "charter" ? await createPlannedLegs(db, d.from, d.to, roundTrip) : [];
  await db.transaction(async (tx) => {
    await tx.prepare("SELECT set_config('app.staff_role', 'system', true), set_config('app.actor_email', ?, true)").bind(authorization.email).run();
    await tx.prepare(
      `INSERT INTO quotes (id, idempotency_key, request_hash, locale, name, phone, email, organization, origin, destination, round_trip, flight_date, flight_time, passengers, notes, service, extras)
       VALUES (?, ?, 'staff', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]'::jsonb)`,
    ).bind(id, crypto.randomUUID(), d.locale, d.name, d.phone, d.email, d.org, d.from, d.to, roundTrip ? 1 : 0, d.date, d.time, d.pax, note, d.service).run();
    await tx.prepare("INSERT INTO quote_status_history (quote_id, from_status, to_status, actor, note) VALUES (?, NULL, 'requested', ?, 'Entered by staff.')").bind(id, authorization.email).run();
    for (const leg of legs) {
      await tx.prepare("INSERT INTO flight_legs (id, quote_id, leg_order, origin, destination, planned_km) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(leg.id, id, leg.legOrder, leg.origin, leg.destination, leg.plannedKm).run();
    }
    await tx.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'quote_entered', 'quote', ?, ?)").bind(authorization.email, id, `${d.from} → ${d.to}`).run();
  });
  return NextResponse.json({ ok: true, id }, { headers: privateHeaders });
});
