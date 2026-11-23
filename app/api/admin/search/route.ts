import { NextResponse } from "next/server";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { adminRoles, hasRole } from "@/lib/admin-dev";
import { apiRoute } from "@/lib/api-route";
import { getDatabase } from "@/lib/db";

// Search across the admin from the header: requests and customers for dispatchers, applications and staff for HR, aircraft
// and destinations for content editors; owners see all of it. A few results per kind, each saying where it opens.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

type Hit = { kind: "request" | "customer" | "application" | "staff" | "aircraft" | "destination"; id: string; title: string; detail: string; status?: string };

export const GET = apiRoute("admin-search", async (request: Request) => {
  const authorization = await requireAdmin(request, [...adminRoles]);
  if (isAdminResponse(authorization)) return authorization;
  const term = (new URL(request.url).searchParams.get("q") ?? "").trim().toLowerCase().replace(/[%_\\]/g, "").slice(0, 80);
  if (term.length < 2) return NextResponse.json({ ok: true, items: [] }, { headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const like = `%${term}%`;
  const digits = term.replace(/\D/g, "");
  // Phone numbers are compared by their digits; with fewer than four digits typed, "x" can never match a string of digits.
  const phoneLike = digits.length >= 4 ? `%${digits}%` : "x";
  const hits: Hit[] = [];
  const add = async (kind: Hit["kind"], sql: string, values: unknown[]) => {
    const rows = await db.prepare(sql).bind(...values).all<{ id: string; title: string; detail: string; status?: string }>();
    hits.push(...rows.results.map((row) => ({ kind, ...row })));
  };
  if (hasRole(authorization, "dispatcher")) {
    await add("request",
      `SELECT id, name AS title, origin || ' → ' || destination || ' · ' || flight_date AS detail, status FROM quotes
       WHERE lower(id) LIKE ? OR lower(name) LIKE ? OR lower(email) LIKE ? OR regexp_replace(phone, '\\D', '', 'g') LIKE ? OR lower(origin) LIKE ? OR lower(destination) LIKE ? OR lower(organization) LIKE ?
       ORDER BY created_at DESC LIMIT 6`, [like, like, like, phoneLike, like, like, like]);
    await add("customer",
      `SELECT id::text AS id, full_name AS title, trim(both ' ·' from concat_ws(' · ', nullif(phone, ''), nullif(email, ''), nullif(organization, ''))) AS detail FROM customers
       WHERE lower(full_name) LIKE ? OR lower(email) LIKE ? OR regexp_replace(phone, '\\D', '', 'g') LIKE ? OR lower(organization) LIKE ?
       ORDER BY updated_at DESC LIMIT 6`, [like, like, phoneLike, like]);
  }
  if (hasRole(authorization, "hr")) {
    await add("application",
      `SELECT id::text AS id, full_name AS title, email AS detail FROM career_interests
       WHERE lower(full_name) LIKE ? OR lower(email) LIKE ? OR regexp_replace(phone, '\\D', '', 'g') LIKE ? ORDER BY created_at DESC LIMIT 6`, [like, like, phoneLike]);
    await add("staff",
      `SELECT id::text AS id, full_name AS title, role_title AS detail FROM staff_members
       WHERE lower(full_name) LIKE ? OR lower(role_title) LIKE ? OR lower(email) LIKE ? ORDER BY lower(full_name) LIMIT 6`, [like, like, like]);
  }
  if (hasRole(authorization, "content_editor")) {
    await add("aircraft", "SELECT id, name AS title, '' AS detail FROM aircraft WHERE lower(name) LIKE ? ORDER BY name LIMIT 6", [like]);
    await add("destination", "SELECT id, name_mn AS title, name_en AS detail FROM destinations WHERE lower(name_mn) LIKE ? OR lower(name_en) LIKE ? ORDER BY name_en LIMIT 6", [like, like]);
  }
  return NextResponse.json({ ok: true, items: hits }, { headers: privateHeaders });
});
