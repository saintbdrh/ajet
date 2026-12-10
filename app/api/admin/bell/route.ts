import { NextResponse } from "next/server";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { adminRoles, hasRole } from "@/lib/admin-dev";
import { apiRoute } from "@/lib/api-route";
import { getDatabase } from "@/lib/db";

// The bell in the admin header: what happened in the last 14 days that the signed-in person should know about. New requests
// and the client's answers for dispatchers, new applications for HR, failed messages for owners. The browser remembers what
// was already seen; nothing is stored here.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

// `status` is where the request stands now; `handled` marks one that has moved on since (for example a "new request" that
// is already being reviewed or was closed), so it is not counted as unread.
type Item = { key: string; kind: "new_request" | "client_approved" | "client_declined" | "application" | "failed_message" | "shop_order" | "inquiry"; at: string; title: string; ref: string; status?: string; handled?: boolean };

export const GET = apiRoute("admin-bell", async (request: Request) => {
  const authorization = await requireAdmin(request, [...adminRoles]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const role = authorization.role;
  const items: Item[] = [];
  if (hasRole(authorization, "dispatcher")) {
    const rows = await db.prepare(
      `SELECT h.id, h.created_at AS at, h.to_status, h.quote_id AS ref, q.name, q.origin, q.destination, q.status
       FROM quote_status_history h JOIN quotes q ON q.id = h.quote_id
       WHERE h.created_at > CURRENT_TIMESTAMP - interval '14 days'
         AND ((h.from_status IS NULL AND h.to_status = 'requested') OR h.to_status IN ('approved', 'declined'))
       ORDER BY h.created_at DESC LIMIT 30`,
    ).all<{ id: number; at: string; to_status: string; ref: string; name: string; origin: string; destination: string; status: string }>();
    items.push(...rows.results.map((row) => ({
      key: `q${row.id}`, at: row.at, ref: row.ref, title: `${row.name} · ${row.origin} → ${row.destination}`, status: row.status,
      handled: row.status !== row.to_status,
      kind: (row.to_status === "approved" ? "client_approved" : row.to_status === "declined" ? "client_declined" : "new_request") as Item["kind"],
    })));
  }
  if (hasRole(authorization, "dispatcher")) {
    // Merch orders and Work With Us enquiries (Orders & enquiries screen). Investor enquiries are for owners only.
    const [orders, inquiries] = await Promise.all([
      db.prepare(
        "SELECT id, created_at AS at, name, status FROM shop_orders WHERE created_at > CURRENT_TIMESTAMP - interval '14 days' ORDER BY created_at DESC LIMIT 20",
      ).all<{ id: string; at: string; name: string; status: string }>(),
      db.prepare(
        `SELECT id, created_at AS at, name, organization, status FROM business_inquiries
         WHERE created_at > CURRENT_TIMESTAMP - interval '14 days' AND (? = 1 OR kind = 'partner') ORDER BY created_at DESC LIMIT 20`,
      ).bind(role === "owner" ? 1 : 0).all<{ id: string; at: string; name: string; organization: string; status: string }>(),
    ]);
    items.push(...orders.results.map((row) => ({ key: `s${row.id}`, kind: "shop_order" as const, at: row.at, ref: row.id, title: row.name, handled: row.status !== "requested" })));
    items.push(...inquiries.results.map((row) => ({
      key: `i${row.id}`, kind: "inquiry" as const, at: row.at, ref: row.id, title: row.organization ? `${row.name} · ${row.organization}` : row.name, handled: row.status !== "new",
    })));
  }
  if (hasRole(authorization, "hr")) {
    const rows = await db.prepare(
      "SELECT id::text AS id, created_at AS at, full_name FROM career_interests WHERE created_at > CURRENT_TIMESTAMP - interval '14 days' ORDER BY created_at DESC LIMIT 20",
    ).all<{ id: string; at: string; full_name: string }>();
    items.push(...rows.results.map((row) => ({ key: `a${row.id}`, kind: "application" as const, at: row.at, ref: row.id, title: row.full_name })));
  }
  if (role === "owner") {
    const rows = await db.prepare(
      "SELECT id, created_at AS at, channel, recipient FROM notification_outbox WHERE status = 'failed' AND created_at > CURRENT_TIMESTAMP - interval '14 days' ORDER BY created_at DESC LIMIT 20",
    ).all<{ id: number; at: string; channel: string; recipient: string }>();
    items.push(...rows.results.map((row) => ({ key: `m${row.id}`, kind: "failed_message" as const, at: row.at, ref: String(row.id), title: `${row.channel.toUpperCase()} · ${row.recipient}` })));
  }
  items.sort((a, b) => b.at.localeCompare(a.at));
  return NextResponse.json({ ok: true, items: items.slice(0, 40) }, { headers: privateHeaders });
});
