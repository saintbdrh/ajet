// When the helicopters are free: the public calendars (days that cannot be requested), the quote API (refuses those days), the
// dispatcher's confirmation (never two bookings on one helicopter) and the admin Schedule screen all read it from here.
//
// A request of up to 8 people takes one helicopter; 9 to 16 people take both (quotes.second_aircraft_id, migration 0032).
// A helicopter is busy while a confirmed or completed request holds it (quotes.booked_from / booked_until, migration 0028) or while
// a block covers it (aircraft_blocks: a manual block or maintenance; aircraft_id NULL = every helicopter). Cancelling a request
// (status closed) frees its time by itself, because only confirmed and completed requests count.
//
// Times are Ulaanbaatar time (UTC+8 all year). Flying hours are 07:00–19:00 (lib/flight-locations.ts DEPARTURE_TIMES).
import type { Database } from "@/lib/db";

export const UB_OFFSET = "+08:00";
export const DAY_OPEN = "07:00";
export const DAY_CLOSE = "19:00";

/** "2026-12-01", "09:30" → the instant, as an ISO string. */
export const ubInstant = (day: string, time: string) => new Date(`${day}T${time}:00${UB_OFFSET}`).toISOString();
/** An instant → { day: "2026-12-01", time: "09:30" } in Ulaanbaatar. */
export function ubParts(value: string | Date): { day: string; time: string } {
  const shifted = new Date(new Date(value).getTime() + 8 * 3_600_000).toISOString();
  return { day: shifted.slice(0, 10), time: shifted.slice(11, 16) };
}
export const isDayString = (value: unknown): value is string =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

const HOLDING = "('confirmed', 'completed')";

/**
 * Days between `from` and `to` (inclusive) that cannot be requested by a group needing `needed` helicopters (1 for up to 8
 * people, 2 for 9 to 16): fewer published helicopters than that are free of bookings and blocks during the day's flying hours, or
 * the whole fleet is blocked. With no helicopter in the database yet, any confirmed flight fills the day. A database error leaves
 * every day open (logged): availability must never stop a request from being sent.
 */
export async function unavailableDays(db: Database | null, from: string, to: string, needed = 1): Promise<string[]> {
  if (!db || !isDayString(from) || !isDayString(to) || to < from) return [];
  const want = needed > 1 ? 2 : 1;
  try {
    const rows = await db.prepare(
      `WITH days AS (
         SELECT to_char(d, 'YYYY-MM-DD') AS day,
                (to_char(d, 'YYYY-MM-DD') || ' ${DAY_OPEN}:00${UB_OFFSET}')::timestamptz AS open_at,
                (to_char(d, 'YYYY-MM-DD') || ' ${DAY_CLOSE}:00${UB_OFFSET}')::timestamptz AS close_at
         FROM generate_series(?::date, ?::date, interval '1 day') AS d
       ), fleet AS (
         SELECT id FROM aircraft WHERE is_published = 1 AND is_placeholder = 0
       )
       SELECT day FROM days WHERE
         EXISTS (SELECT 1 FROM aircraft_blocks b WHERE b.aircraft_id IS NULL AND b.starts_at < close_at AND b.ends_at > open_at)
         OR ((SELECT count(*) FROM fleet) > 0 AND (
           SELECT count(*) FROM fleet f
           WHERE NOT EXISTS (SELECT 1 FROM aircraft_blocks b WHERE b.aircraft_id = f.id AND b.starts_at < close_at AND b.ends_at > open_at)
             AND NOT EXISTS (SELECT 1 FROM quotes q WHERE (q.assigned_aircraft_id = f.id OR q.second_aircraft_id = f.id) AND q.status IN ${HOLDING}
                               AND q.booked_from < close_at AND q.booked_until > open_at)) < ?::int)
         OR ((SELECT count(*) FROM fleet) = 0 AND EXISTS (
           SELECT 1 FROM quotes q WHERE q.status IN ${HOLDING} AND q.booked_from < close_at AND q.booked_until > open_at))
       ORDER BY day`,
    ).bind(from, to, want).all<{ day: string }>();
    return rows.results.map((row) => row.day);
  } catch (error) {
    console.error("[availability] Could not read the schedule; every day stays open.", error);
    return [];
  }
}

export type Conflict = { kind: "booking" | "block" | "maintenance"; id: string; startsAt: string; endsAt: string };

/**
 * What already holds `aircraftId` between `from` and `until` (ISO instants): other confirmed flights and blocks. Inside a
 * transaction, lock the helicopter first (lockAircraft) so two dispatchers cannot confirm the same time at once.
 */
export async function scheduleConflicts(db: Database, aircraftId: string, from: string, until: string, exceptQuoteId = ""): Promise<Conflict[]> {
  const rows = await db.prepare(
    `SELECT 'booking' AS kind, id, booked_from AS starts_at, booked_until AS ends_at FROM quotes
     WHERE (assigned_aircraft_id = ? OR second_aircraft_id = ?) AND status IN ${HOLDING} AND id <> ? AND booked_from < ?::timestamptz AND booked_until > ?::timestamptz
     UNION ALL
     SELECT kind, id, starts_at, ends_at FROM aircraft_blocks
     WHERE (aircraft_id = ? OR aircraft_id IS NULL) AND starts_at < ?::timestamptz AND ends_at > ?::timestamptz
     ORDER BY starts_at`,
  ).bind(aircraftId, aircraftId, exceptQuoteId, until, from, aircraftId, until, from).all<{ kind: Conflict["kind"]; id: string; starts_at: string; ends_at: string }>();
  return rows.results.map((row) => ({ kind: row.kind, id: row.id, startsAt: row.starts_at, endsAt: row.ends_at }));
}

/** Serialises schedule changes for one helicopter for the rest of the transaction. */
export async function lockAircraft(tx: Database, aircraftId: string): Promise<boolean> {
  return !!(await tx.prepare("SELECT id FROM aircraft WHERE id = ? FOR UPDATE").bind(aircraftId).first<{ id: string }>());
}

/** How a request's status reads on the schedule: still being arranged, holding its time, or not going ahead. */
export type ScheduleState = "pending" | "confirmed" | "cancelled";
export const scheduleState = (status: string): ScheduleState =>
  status === "confirmed" || status === "completed" ? "confirmed" : status === "closed" || status === "declined" || status === "expired" ? "cancelled" : "pending";
