import { NextResponse } from "next/server";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { adminRoles } from "@/lib/admin-dev";
import { apiRoute } from "@/lib/api-route";
import { getDatabase } from "@/lib/db";
import { todayItems } from "@/lib/today";

// The numbers on the admin start page ("Today"): what needs attention for the signed-in role.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

export const GET = apiRoute("admin-today", async (request: Request) => {
  const authorization = await requireAdmin(request, [...adminRoles]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  return NextResponse.json({ ok: true, items: await todayItems(db, authorization.role) }, { headers: privateHeaders });
});
