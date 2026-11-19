import { NextResponse } from "next/server";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { getDatabase } from "@/lib/db";
import { listApplications } from "@/lib/hr";

// Applications (HR and owners): the list, filtered by status, posting and a search of name, email or phone.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

export const GET = apiRoute("admin-applications-list", async (request: Request) => {
  const authorization = await requireAdmin(request, ["hr"]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const url = new URL(request.url);
  const items = await listApplications(db, { status: url.searchParams.get("status") ?? undefined, job: url.searchParams.get("job") ?? undefined, search: url.searchParams.get("q") ?? undefined });
  return NextResponse.json({ ok: true, items }, { headers: privateHeaders });
});
