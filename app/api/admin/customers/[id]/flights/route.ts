import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { getDatabase } from "@/lib/db";

// Earlier flights recorded by hand for a customer (before the system existed). Owners and dispatchers.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };
type Context = { params: Promise<{ id: string }> };

const idSchema = z.string().uuid();
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ulaanbaatar" });
const flightSchema = z.object({
  // Optional: an exact date when known. It cannot be in the future (a flight that has not happened is not a past flight).
  flownOn: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]).default("").refine((value) => value === "" || (!Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && value <= today())),
  flights: z.number().int().min(1).max(1000).default(1),
  origin: z.string().trim().max(120).default(""),
  destination: z.string().trim().max(120).default(""),
  note: z.string().trim().max(500).default(""),
});

export const POST = apiRoute("admin-customer-flight-add", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["dispatcher"]);
  if (isAdminResponse(authorization)) return authorization;
  const id = idSchema.safeParse((await params).id);
  const parsed = flightSchema.safeParse(await request.json().catch(() => null));
  if (!id.success || !parsed.success) return NextResponse.json({ ok: false, error: "Enter how many flights, and a date that is not in the future." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const exists = await db.prepare("SELECT id FROM customers WHERE id = ?").bind(id.data).first();
  if (!exists) return NextResponse.json({ ok: false, error: "Customer not found." }, { status: 404, headers: privateHeaders });
  const flightId = crypto.randomUUID();
  const d = parsed.data;
  await db.batch([
    db.prepare(
      `INSERT INTO customer_flights (id, customer_id, flown_on, flights, origin, destination, note, recorded_by)
       VALUES (?, ?, NULLIF(?, '')::date, ?, ?, ?, ?, ?)`,
    ).bind(flightId, id.data, d.flownOn, d.flights, d.origin, d.destination, d.note, authorization.email),
    db.prepare("UPDATE customers SET updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(id.data),
    db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'customer_flight_added', 'customer', ?, ?)")
      .bind(authorization.email, id.data, `${d.flights} earlier flight(s)${d.flownOn ? ` on ${d.flownOn}` : ""}`),
  ]);
  return NextResponse.json({ ok: true, id: flightId }, { headers: privateHeaders });
});

export const DELETE = apiRoute("admin-customer-flight-remove", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["dispatcher"]);
  if (isAdminResponse(authorization)) return authorization;
  const id = idSchema.safeParse((await params).id);
  const flightId = idSchema.safeParse(new URL(request.url).searchParams.get("flightId"));
  if (!id.success || !flightId.success) return NextResponse.json({ ok: false, error: "Flight not found." }, { status: 404, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const removed = await db.prepare("DELETE FROM customer_flights WHERE id = ? AND customer_id = ?").bind(flightId.data, id.data).run();
  if (!removed.meta.changes) return NextResponse.json({ ok: false, error: "Flight not found." }, { status: 404, headers: privateHeaders });
  await db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'customer_flight_removed', 'customer', ?, 'an earlier flight was removed')").bind(authorization.email, id.data).run();
  return NextResponse.json({ ok: true }, { headers: privateHeaders });
});
