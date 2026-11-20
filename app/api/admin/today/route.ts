import { NextResponse } from "next/server";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { adminRoles } from "@/lib/admin-dev";
import { apiRoute } from "@/lib/api-route";
import { getDatabase } from "@/lib/db";
import { recentActivity, todayItems, upcomingFlights } from "@/lib/today";

// The admin start page ("Today"): what needs attention, the flights coming up and the latest activity, for the signed-in role.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

export const GET = apiRoute("admin-today", async (request: Request) => {
  const authorization = await requireAdmin(request, [...adminRoles]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const [items, upcoming, activity] = await Promise.all([todayItems(db, authorization.role), upcomingFlights(db, authorization.role), recentActivity(db, authorization.role)]);
  return NextResponse.json({ ok: true, items, upcoming, activity }, { headers: privateHeaders });
});
