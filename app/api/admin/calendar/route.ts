import { NextResponse } from "next/server";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { getDatabase } from "@/lib/db";

// The flight calendar: every request with a flight date in the range that is still going ahead (closed, declined and expired
// ones are left out), so dispatchers see confirmed flights and the ones still being arranged side by side.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };
const isDay = (value: string | null): value is string => !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

export const GET = apiRoute("admin-calendar", async (request: Request) => {
  const authorization = await requireAdmin(request, ["dispatcher"]);
  if (isAdminResponse(authorization)) return authorization;
  const url = new URL(request.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  if (!isDay(from) || !isDay(to) || to < from || Date.parse(to) - Date.parse(from) > 62 * 86_400_000) {
    return NextResponse.json({ ok: false, error: "Choose a range of at most two months." }, { status: 400, headers: privateHeaders });
  }
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const rows = await db.prepare(
    `SELECT id, flight_date AS date, flight_time AS time, origin, destination, name, passengers, status, coalesce(service, 'charter') AS service
     FROM quotes WHERE flight_date >= ? AND flight_date <= ? AND status NOT IN ('closed', 'declined', 'expired')
     ORDER BY flight_date, flight_time, id LIMIT 500`,
  ).bind(from, to).all();
  return NextResponse.json({ ok: true, items: rows.results }, { headers: privateHeaders });
});
