import { NextResponse } from "next/server";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { getDatabase } from "@/lib/db";

// Who changed what (owners only): the admin audit log, newest first. By default only what people did; `?all=1` also shows the
// database's own records (INSERT, UPDATE, … written by triggers). `q` searches the person, action, item and details.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

export const GET = apiRoute("admin-audit", async (request: Request) => {
  const authorization = await requireAdmin(request, ["owner"]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const url = new URL(request.url);
  const all = url.searchParams.get("all") === "1";
  const term = (url.searchParams.get("q") ?? "").trim().toLowerCase().replace(/[%_\\]/g, "").slice(0, 80);
  const where: string[] = [];
  const values: unknown[] = [];
  if (!all) where.push("action ~ '^[a-z][a-z_]*$'");
  if (term) {
    where.push("(lower(actor) LIKE ? OR lower(action) LIKE ? OR lower(entity) LIKE ? OR lower(entity_id) LIKE ? OR lower(detail) LIKE ?)");
    values.push(...Array(5).fill(`%${term}%`));
  }
  const rows = await db.prepare(
    `SELECT id, created_at AS at, actor, action, entity, entity_id AS ref, left(detail, 400) AS detail FROM admin_audit_log
     ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY created_at DESC, id DESC LIMIT 300`,
  ).bind(...values).all();
  return NextResponse.json({ ok: true, items: rows.results }, { headers: privateHeaders });
});
