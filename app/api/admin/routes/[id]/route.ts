import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { revalidatePublicContent } from "@/lib/content-cache";
import { getDatabase } from "@/lib/db";
import { majorToMinor } from "@/lib/money";
import { routeFields } from "@/lib/routes";

// One route or tour: edit it (a tour's stops are replaced as a whole) or delete it. The lake tour is edited, never deleted.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };
type Context = { params: Promise<{ id: string }> };
const validId = (id: string) => /^[a-z0-9][a-z0-9-]{1,39}$/.test(id);

export const PATCH = apiRoute("admin-route-update", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const { id } = await params;
  const parsed = routeFields.safeParse(await request.json().catch(() => null));
  if (!validId(id) || !parsed.success) return NextResponse.json({ ok: false, error: parsed.success ? "Route not found." : parsed.error.issues[0]?.message ?? "Check the route." }, { status: 400, headers: privateHeaders });
  const r = parsed.data;
  if (r.kind === "tour" && r.stops.length < 2) return NextResponse.json({ ok: false, error: "A tour needs at least two stops." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const existing = await db.prepare("SELECT kind FROM routes WHERE id = ?").bind(id).first<{ kind: string }>();
  if (!existing) return NextResponse.json({ ok: false, error: "Route not found." }, { status: 404, headers: privateHeaders });
  if (existing.kind !== r.kind) return NextResponse.json({ ok: false, error: "A route cannot change between standard and tour." }, { status: 400, headers: privateHeaders });
  if (r.kind === "standard") {
    const places = await db.prepare("SELECT count(*)::int AS n FROM route_places WHERE kind = 'planner' AND id IN (?, ?)").bind(r.fromPlace, r.toPlace).first<{ n: number }>();
    if ((places?.n ?? 0) !== 2) return NextResponse.json({ ok: false, error: "Both ends must be planner places." }, { status: 400, headers: privateHeaders });
  }
  const priceMinor = r.packagePrice !== null && r.packageCurrency ? majorToMinor(String(r.packagePrice), r.packageCurrency) : null;
  await db.transaction(async (tx) => {
    await tx.prepare(
      `UPDATE routes SET name_mn = ?, name_en = ?, from_place = ?, to_place = ?, flight_minutes = ?, note_mn = ?, note_en = ?, pricing_item_id = ?, show_price = ?,
         package_price_minor = ?, package_currency = ?, package_party = ?, notice_mn = ?, notice_en = ?, is_published = ?, order_index = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
    ).bind(r.nameMn, r.nameEn, r.kind === "standard" ? r.fromPlace : null, r.kind === "standard" ? r.toPlace : null, r.flightMinutes, r.noteMn, r.noteEn,
      r.kind === "standard" ? r.pricingItemId : null, r.showPrice && r.kind === "standard" ? 1 : 0, priceMinor, r.packageCurrency, r.packageParty, r.noticeMn, r.noticeEn,
      r.isPublished ? 1 : 0, r.orderIndex, authorization.email, id).run();
    if (r.kind === "tour") {
      await tx.prepare("DELETE FROM route_stops WHERE route_id = ?").bind(id).run();
      for (const stop of r.stops) await tx.prepare("INSERT INTO route_stops (route_id, position, variant, name_mn, name_en) VALUES (?, ?, ?, ?, ?)").bind(id, stop.position, stop.variant, stop.mn, stop.en).run();
    }
    await tx.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'route_updated', 'route', ?, ?)").bind(authorization.email, id, `${r.nameEn} (${r.isPublished ? "published" : "hidden"})`).run();
  });
  revalidatePublicContent();
  revalidatePath("/[locale]", "layout");
  return NextResponse.json({ ok: true }, { headers: privateHeaders });
});

export const DELETE = apiRoute("admin-route-delete", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const { id } = await params;
  if (!validId(id)) return NextResponse.json({ ok: false, error: "Route not found." }, { status: 404, headers: privateHeaders });
  if (id === "khagiin-khar") return NextResponse.json({ ok: false, error: "The lake tour is part of the website. Edit it instead of deleting it." }, { status: 409, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const removed = await db.prepare("DELETE FROM routes WHERE id = ?").bind(id).run();
  if (!removed.meta.changes) return NextResponse.json({ ok: false, error: "Route not found." }, { status: 404, headers: privateHeaders });
  await db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'route_deleted', 'route', ?, 'route deleted')").bind(authorization.email, id).run();
  revalidatePublicContent();
  revalidatePath("/[locale]", "layout");
  return NextResponse.json({ ok: true }, { headers: privateHeaders });
});
