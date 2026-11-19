// What needs a person's attention today, for the admin start page. Every number is a plain count that links to the screen
// where the work is done; which ones a person sees depends on their role. Read-only.
import type { Database } from "@/lib/db";
import type { AdminRole } from "@/lib/admin-dev";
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

export async function todayItems(db: Database, role: AdminRole): Promise<TodayItem[]> {
  const today = ulaanbaatarToday();
  const items: TodayItem[] = [];
  if (role === "owner" || role === "dispatcher") {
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
  if (role === "owner" || role === "hr") {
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
