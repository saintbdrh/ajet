import { NextResponse } from "next/server";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { getDatabase } from "@/lib/db";
import { withStaffDatabase } from "@/lib/staff-db";

// Reports (owners and dispatchers): requests and how many became flights, flights flown, busiest routes and services, and
// the value of offers. Months are counted in Mongolian time. Only what is in the database is counted: offer values come from
// the amounts staff entered on offers, nothing is estimated. Flight legs are read with the staff role set (row security).
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };
const TZ = "Asia/Ulaanbaatar";

export const GET = apiRoute("admin-reports", async (request: Request) => {
  const authorization = await requireAdmin(request, ["dispatcher"]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const asked = Number(new URL(request.url).searchParams.get("months") ?? 12);
  const months = Number.isInteger(asked) ? Math.min(24, Math.max(1, asked)) : 12;
  // The first day of the oldest month shown, as a timestamp (months is a checked integer, so it is safe in the SQL text).
  const since = `((date_trunc('month', CURRENT_TIMESTAMP AT TIME ZONE '${TZ}') - interval '${months - 1} months') AT TIME ZONE '${TZ}')`;
  const month = (column: string) => `to_char(date_trunc('month', ${column} AT TIME ZONE '${TZ}'), 'YYYY-MM')`;

  const report = await withStaffDatabase(db, authorization, async (tx) => {
    const requests = await tx.prepare(
      `SELECT ${month("q.created_at")} AS month, count(*)::int AS requests,
         count(*) FILTER (WHERE EXISTS (SELECT 1 FROM quote_status_history h WHERE h.quote_id = q.id AND h.to_status IN ('confirmed', 'completed')))::int AS won
       FROM quotes q WHERE q.created_at >= ${since} GROUP BY 1 ORDER BY 1`,
    ).all<{ month: string; requests: number; won: number }>();
    const flights = await tx.prepare(
      `SELECT ${month("completed_at")} AS month, count(*)::int AS legs, COALESCE(sum(COALESCE(actual_km, planned_km)), 0)::float AS km,
         COALESCE(sum(block_minutes), 0)::int AS minutes, COALESCE(sum(pax), 0)::int AS passengers
       FROM flight_legs WHERE completed_at >= ${since} GROUP BY 1 ORDER BY 1`,
    ).all<{ month: string; legs: number; km: number; minutes: number; passengers: number }>();
    const funnel = await tx.prepare(
      `SELECT count(*)::int AS requests,
         count(*) FILTER (WHERE EXISTS (SELECT 1 FROM quote_status_history h WHERE h.quote_id = q.id AND h.to_status = 'quoted'))::int AS offered,
         count(*) FILTER (WHERE EXISTS (SELECT 1 FROM quote_status_history h WHERE h.quote_id = q.id AND h.to_status = 'approved'))::int AS approved,
         count(*) FILTER (WHERE EXISTS (SELECT 1 FROM quote_status_history h WHERE h.quote_id = q.id AND h.to_status IN ('confirmed', 'completed')))::int AS confirmed,
         count(*) FILTER (WHERE q.status = 'completed')::int AS completed,
         count(*) FILTER (WHERE q.status IN ('declined', 'expired'))::int AS lost
       FROM quotes q WHERE q.created_at >= ${since}`,
    ).first<{ requests: number; offered: number; approved: number; confirmed: number; completed: number; lost: number }>();
    const routes = await tx.prepare(
      `SELECT origin, destination, count(*)::int AS requests, count(*) FILTER (WHERE status IN ('confirmed', 'completed'))::int AS won
       FROM quotes WHERE created_at >= ${since} GROUP BY origin, destination ORDER BY requests DESC, origin LIMIT 8`,
    ).all<{ origin: string; destination: string; requests: number; won: number }>();
    const services = await tx.prepare(
      `SELECT service, count(*)::int AS requests FROM quotes WHERE created_at >= ${since} GROUP BY service ORDER BY requests DESC`,
    ).all<{ service: string; requests: number }>();
    const offers = await tx.prepare(
      `SELECT currency, count(*) FILTER (WHERE status <> 'draft')::int AS sent, COALESCE(sum(amount_minor) FILTER (WHERE status <> 'draft'), 0)::bigint AS sent_minor,
         count(*) FILTER (WHERE status = 'approved')::int AS approved, COALESCE(sum(amount_minor) FILTER (WHERE status = 'approved'), 0)::bigint AS approved_minor
       FROM quote_revisions WHERE COALESCE(sent_at, created_at) >= ${since} GROUP BY currency ORDER BY currency`,
    ).all<{ currency: string; sent: number; sent_minor: number; approved: number; approved_minor: number }>();
    const customers = await tx.prepare(
      `SELECT c.id, c.full_name AS name, count(*)::int AS requests, count(*) FILTER (WHERE q.status IN ('confirmed', 'completed'))::int AS won
       FROM quotes q JOIN customers c ON c.id = q.customer_id WHERE q.created_at >= ${since}
       GROUP BY c.id, c.full_name ORDER BY requests DESC, c.full_name LIMIT 6`,
    ).all<{ id: string; name: string; requests: number; won: number }>();
    return { requests: requests.results, flights: flights.results, funnel, routes: routes.results, services: services.results, offers: offers.results, customers: customers.results };
  });

  // Every month in the range, oldest first, including empty ones.
  const [year, monthNow] = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit" }).format(new Date()).split("-").map(Number);
  const keys = Array.from({ length: months }, (_, index) => {
    const date = new Date(Date.UTC(year, monthNow - 1 - (months - 1 - index), 1));
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
  });
  const monthly = keys.map((key) => {
    const r = report.requests.find((row) => row.month === key);
    const f = report.flights.find((row) => row.month === key);
    return { month: key, requests: r?.requests ?? 0, won: r?.won ?? 0, legs: f?.legs ?? 0, km: Math.round(f?.km ?? 0), minutes: f?.minutes ?? 0, passengers: f?.passengers ?? 0 };
  });
  return NextResponse.json({
    ok: true, months, monthly,
    funnel: report.funnel ?? { requests: 0, offered: 0, approved: 0, confirmed: 0, completed: 0, lost: 0 },
    routes: report.routes, services: report.services, customers: report.customers,
    offers: report.offers.map((row) => ({ currency: row.currency, sent: row.sent, sentMinor: Number(row.sent_minor), approved: row.approved, approvedMinor: Number(row.approved_minor) })),
  }, { headers: privateHeaders });
});
