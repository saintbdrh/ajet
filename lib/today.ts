// What needs a person's attention today, for the admin start page. Every number is a plain count that links to the screen
// where the work is done; which ones a person sees depends on their role. Read-only.
import type { Database } from "@/lib/db";
import { hasRole, type AdminRole } from "@/lib/admin-dev";

/** The signed-in person: main role plus any combined (extra) roles. */
type Who = { role: AdminRole; extraRoles?: readonly AdminRole[] };
import { ulaanbaatarToday } from "@/lib/hr";

export type TodayItem = {
  id: "new_requests" | "in_review" | "waiting_client" | "awaiting_confirmation" | "flights_soon" | "new_applications" | "licences" | "failed_messages";
  count: number;
  /** The screen and, for requests, the status filter the item opens. */
  tab: "quotes" | "hr" | "notifications";
  filter?: string;
  /** Whether a number above zero means someone must act (shown highlighted). */
  urgent: boolean;
};

const count = async (db: Database, sql: string, ...values: unknown[]) => (await db.prepare(sql).bind(...values).first<{ n: number }>())?.n ?? 0;

export async function todayItems(db: Database, who: Who): Promise<TodayItem[]> {
  const role = who.role;
  const dispatcher = hasRole(who, "dispatcher");
  const hr = hasRole(who, "hr");
  const today = ulaanbaatarToday();
  const items: TodayItem[] = [];
  if (dispatcher) {
    const byStatus = new Map((await db.prepare("SELECT status, count(*)::int AS n FROM quotes WHERE status IN ('requested', 'in_review', 'quoted', 'approved') GROUP BY status").all<{ status: string; n: number }>()).results.map((row) => [row.status, row.n]));
    const soon = await count(db, "SELECT count(*)::int AS n FROM quotes WHERE status = 'confirmed' AND flight_date >= ? AND flight_date <= to_char(?::date + 7, 'YYYY-MM-DD')", today, today);
    items.push(
      { id: "new_requests", count: byStatus.get("requested") ?? 0, tab: "quotes", filter: "requested", urgent: true },
      { id: "in_review", count: byStatus.get("in_review") ?? 0, tab: "quotes", filter: "in_review", urgent: false },
      { id: "waiting_client", count: byStatus.get("quoted") ?? 0, tab: "quotes", filter: "quoted", urgent: false },
      { id: "awaiting_confirmation", count: byStatus.get("approved") ?? 0, tab: "quotes", filter: "approved", urgent: true },
      { id: "flights_soon", count: soon, tab: "quotes", filter: "confirmed", urgent: false },
    );
  }
  if (hr) {
    items.push(
      { id: "new_applications", count: await count(db, "SELECT count(*)::int AS n FROM career_interests WHERE status = 'new'"), tab: "hr", urgent: true },
      { id: "licences", count: await count(db, "SELECT count(*)::int AS n FROM staff_members WHERE (ended_on IS NULL OR ended_on >= ?::date) AND licence_expires_on IS NOT NULL AND licence_expires_on <= ?::date + 60", today, today), tab: "hr", urgent: true },
    );
  }
  if (role === "owner") {
    items.push({ id: "failed_messages", count: await count(db, "SELECT count(*)::int AS n FROM notification_outbox WHERE status = 'failed' AND created_at > CURRENT_TIMESTAMP - interval '14 days'"), tab: "notifications", urgent: true });
  }
  return items;
}

export type UpcomingFlight = {
  id: string; date: string; time: string; origin: string; destination: string; name: string; passengers: number; status: string; service: string;
};

/** Flights coming up in the next `days` days that are confirmed or waiting to be confirmed (dispatchers and owners). */
export async function upcomingFlights(db: Database, who: Who, days = 7): Promise<UpcomingFlight[]> {
  if (!hasRole(who, "dispatcher")) return [];
  const today = ulaanbaatarToday();
  const rows = await db.prepare(
    `SELECT id, flight_date AS date, flight_time AS time, origin, destination, name, passengers, status, coalesce(service, 'charter') AS service
     FROM quotes WHERE status IN ('approved', 'confirmed') AND flight_date >= ? AND flight_date <= to_char(?::date + ?::int, 'YYYY-MM-DD')
     ORDER BY flight_date, flight_time, id LIMIT 20`,
  ).bind(today, today, days).all<UpcomingFlight>();
  return rows.results;
}

export type ActivityEntry =
  | { kind: "status"; at: string; actor: string; ref: string; name: string; from: string | null; to: string }
  | { kind: "audit"; at: string; actor: string; action: string; entity: string; ref: string; detail: string };

/** The latest things that happened, newest first: request status changes for dispatchers, everything for owners. */
export async function recentActivity(db: Database, who: Who, limit = 12): Promise<ActivityEntry[]> {
  const role = who.role;
  const entries: ActivityEntry[] = [];
  if (hasRole(who, "dispatcher")) {
    const rows = await db.prepare(
      `SELECT h.created_at AS at, h.actor, h.quote_id AS ref, q.name, h.from_status AS "from", h.to_status AS "to"
       FROM quote_status_history h JOIN quotes q ON q.id = h.quote_id ORDER BY h.created_at DESC, h.id DESC LIMIT ?`,
    ).bind(limit).all<{ at: string; actor: string; ref: string; name: string; from: string | null; to: string }>();
    entries.push(...rows.results.map((row) => ({ kind: "status" as const, ...row })));
  }
  if (role === "owner") {
    // Actions people took; the database triggers' own records (INSERT, UPDATE, …) are left out.
    const rows = await db.prepare(
      `SELECT created_at AS at, actor, action, entity, entity_id AS ref, detail FROM admin_audit_log
       WHERE action NOT LIKE 'quote%' AND action ~ '^[a-z][a-z_]*$' ORDER BY created_at DESC, id DESC LIMIT ?`,
    ).bind(limit).all<{ at: string; actor: string; action: string; entity: string; ref: string; detail: string }>();
    entries.push(...rows.results.map((row) => ({ kind: "audit" as const, ...row })));
  }
  return entries.sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
}
