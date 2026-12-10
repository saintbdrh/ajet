import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { isDayString, lockAircraft, scheduleState, ubInstant, ubParts } from "@/lib/availability";
import { getDatabase } from "@/lib/db";

// The helicopter schedule (admin Schedule screen, client brief 10.1): every helicopter's confirmed flights, the requests still being
// arranged, cancelled ones, and the blocks (manual or maintenance). Dispatchers add and remove blocks here; a block may not cover a
// confirmed flight (cancel or move the flight first). Confirmed flights block their time by themselves (lib/quote-workflow.ts) and
// free it when cancelled. Times are Ulaanbaatar time.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };
const HOLDING = "('confirmed', 'completed')";

export const GET = apiRoute("admin-schedule", async (request: Request) => {
  const authorization = await requireAdmin(request, ["dispatcher"]);
  if (isAdminResponse(authorization)) return authorization;
  const url = new URL(request.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  if (!isDayString(from) || !isDayString(to) || to < from || Date.parse(to) - Date.parse(from) > 62 * 86_400_000) {
    return NextResponse.json({ ok: false, error: "Choose a range of at most two months." }, { status: 400, headers: privateHeaders });
  }
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const start = ubInstant(from, "00:00");
  const end = new Date(Date.parse(ubInstant(to, "00:00")) + 86_400_000).toISOString();

  const [aircraft, quotes, blocks] = await Promise.all([
    db.prepare("SELECT id, name, seats, is_published FROM aircraft WHERE is_placeholder = 0 ORDER BY order_index, name").all<{ id: string; name: string; seats: number | null; is_published: number }>(),
    db.prepare(
      `SELECT id, name, origin, destination, passengers, status, flight_date, flight_time, assigned_aircraft_id, second_aircraft_id, booked_from, booked_until,
              coalesce(service, 'charter') AS service
       FROM quotes
       WHERE (flight_date >= ? AND flight_date <= ?) OR (status IN ${HOLDING} AND booked_from < ?::timestamptz AND booked_until > ?::timestamptz)
       ORDER BY flight_date, flight_time, id LIMIT 500`,
    ).bind(from, to, end, start).all<{
      id: string; name: string; origin: string; destination: string; passengers: number; status: string; flight_date: string; flight_time: string;
      assigned_aircraft_id: string | null; second_aircraft_id: string | null; booked_from: string | null; booked_until: string | null; service: string;
    }>(),
    db.prepare(
      "SELECT id, aircraft_id, kind, starts_at, ends_at, note, created_by FROM aircraft_blocks WHERE starts_at < ?::timestamptz AND ends_at > ?::timestamptz ORDER BY starts_at",
    ).bind(end, start).all<{ id: string; aircraft_id: string | null; kind: "block" | "maintenance"; starts_at: string; ends_at: string; note: string; created_by: string }>(),
  ]);

  const span = (value: string | null) => (value ? ubParts(value) : null);
  return NextResponse.json({
    ok: true,
    aircraft: aircraft.results.map((item) => ({ id: item.id, name: item.name, seats: item.seats, published: item.is_published === 1 })),
    bookings: quotes.results.map((item) => ({
      id: item.id, name: item.name, route: `${item.origin} → ${item.destination}`, passengers: item.passengers, status: item.status,
      state: scheduleState(item.status), service: item.service, aircraftId: item.assigned_aircraft_id, secondAircraftId: item.second_aircraft_id,
      date: item.flight_date, time: item.flight_time, from: span(item.booked_from), until: span(item.booked_until),
    })),
    blocks: blocks.results.map((item) => ({
      id: item.id, aircraftId: item.aircraft_id, kind: item.kind, note: item.note, createdBy: item.created_by,
      from: ubParts(item.starts_at), until: ubParts(item.ends_at),
    })),
  }, { headers: privateHeaders });
});

const clock = z.string().regex(/^([01][0-9]|2[0-3]):[0-5][0-9]$/);
const day = z.string().refine(isDayString);
const blockSchema = z.object({
  aircraftId: z.string().trim().regex(/^[a-z0-9-]{2,80}$/).nullable(),
  kind: z.enum(["block", "maintenance"]),
  startDate: day, startTime: clock, endDate: day, endTime: clock,
  note: z.string().trim().max(300).default(""),
});

export const POST = apiRoute("admin-schedule-block", async (request: Request) => {
  const authorization = await requireAdmin(request, ["dispatcher"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = blockSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Check the helicopter, the type and the start and end times." }, { status: 400 });
  const input = parsed.data;
  const startsAt = ubInstant(input.startDate, input.startTime);
  const endsAt = ubInstant(input.endDate, input.endTime);
  if (endsAt <= startsAt) return NextResponse.json({ ok: false, error: "The block must end after it starts." }, { status: 400 });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503 });

  const id = `B-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const outcome = await db.transaction(async (tx) => {
    if (input.aircraftId && !(await lockAircraft(tx, input.aircraftId))) return { kind: "unknown_aircraft" } as const;
    // A block may not silently cover a confirmed flight: the dispatcher cancels or moves the flight first.
    const clash = await tx.prepare(
      `SELECT id, booked_from, booked_until FROM quotes
       WHERE status IN ${HOLDING} AND booked_from < ?::timestamptz AND booked_until > ?::timestamptz ${input.aircraftId ? "AND (assigned_aircraft_id = ? OR second_aircraft_id = ?)" : ""}
       ORDER BY booked_from LIMIT 5`,
    ).bind(...(input.aircraftId ? [endsAt, startsAt, input.aircraftId, input.aircraftId] : [endsAt, startsAt])).all<{ id: string; booked_from: string; booked_until: string }>();
    if (clash.results.length) return { kind: "conflict", flights: clash.results } as const;
    await tx.prepare(
      "INSERT INTO aircraft_blocks (id, aircraft_id, kind, starts_at, ends_at, note, created_by) VALUES (?, ?, ?, ?::timestamptz, ?::timestamptz, ?, ?)",
    ).bind(id, input.aircraftId, input.kind, startsAt, endsAt, input.note, authorization.email).run();
    await tx.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'schedule_block_added', 'aircraft_block', ?, ?)")
      .bind(authorization.email, id, `${input.kind}; aircraft=${input.aircraftId ?? "all"}; ${input.startDate} ${input.startTime} – ${input.endDate} ${input.endTime}; ${input.note}`).run();
    return { kind: "added" } as const;
  });
  if (outcome.kind === "unknown_aircraft") return NextResponse.json({ ok: false, error: "Helicopter not found." }, { status: 404 });
  if (outcome.kind === "conflict") {
    const list = outcome.flights.map((flight) => { const a = ubParts(flight.booked_from), b = ubParts(flight.booked_until); return `${flight.id} (${a.day} ${a.time}–${b.day} ${b.time})`; }).join(", ");
    return NextResponse.json({ ok: false, error: `Confirmed flights already hold this time: ${list}. Cancel or move them first.` }, { status: 409 });
  }
  return NextResponse.json({ ok: true, id });
});

export const DELETE = apiRoute("admin-schedule-unblock", async (request: Request) => {
  const authorization = await requireAdmin(request, ["dispatcher"]);
  if (isAdminResponse(authorization)) return authorization;
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!/^B-[A-Z0-9]{8}$/.test(id)) return NextResponse.json({ ok: false, error: "Unknown block." }, { status: 400 });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503 });
  const removed = await db.transaction(async (tx) => {
    const row = await tx.prepare("DELETE FROM aircraft_blocks WHERE id = ? RETURNING id, aircraft_id, kind, starts_at, ends_at").bind(id)
      .first<{ id: string; aircraft_id: string | null; kind: string; starts_at: string; ends_at: string }>();
    if (!row) return false;
    await tx.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'schedule_block_removed', 'aircraft_block', ?, ?)")
      .bind(authorization.email, id, `${row.kind}; aircraft=${row.aircraft_id ?? "all"}; ${row.starts_at} – ${row.ends_at}`).run();
    return true;
  });
  if (!removed) return NextResponse.json({ ok: false, error: "That block no longer exists." }, { status: 404 });
  return NextResponse.json({ ok: true });
});
