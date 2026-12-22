import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { revalidatePublicContent } from "@/lib/content-cache";
import { getDatabase } from "@/lib/db";
import { usableMediaKind } from "@/lib/media-assets";
import { placeFields } from "@/lib/routes";

// One place: edit it (hide it with is_published), or delete it (routes that used it stop being shown).
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };
type Context = { params: Promise<{ id: string }> };
const validId = (id: string) => /^[a-z0-9][a-z0-9-]{1,39}$/.test(id);

export const PATCH = apiRoute("admin-route-place-update", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const { id } = await params;
  const parsed = placeFields.safeParse(await request.json().catch(() => null));
  if (!validId(id) || !parsed.success) return NextResponse.json({ ok: false, error: parsed.success ? "Place not found." : parsed.error.issues[0]?.message ?? "Check the place." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const p = parsed.data;
  if (p.imageKey !== null && await usableMediaKind(db, p.imageKey) !== "image") {
    return NextResponse.json({ ok: false, error: "Choose a photo that has finished uploading." }, { status: 400, headers: privateHeaders });
  }
  const result = await db.prepare(
    `UPDATE route_places SET kind = ?, name_mn = ?, name_en = ?, latitude = ?, longitude = ?, is_published = ?, order_index = ?, image_key = ?, focal_x = ?, focal_y = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
  ).bind(p.kind, p.nameMn, p.nameEn, p.latitude, p.longitude, p.isPublished ? 1 : 0, p.orderIndex, p.imageKey, p.focalX, p.focalY, authorization.email, id).run();
  if (!result.meta.changes) return NextResponse.json({ ok: false, error: "Place not found." }, { status: 404, headers: privateHeaders });
  await db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'route_place_updated', 'route_place', ?, ?)").bind(authorization.email, id, `${p.nameEn} (${p.isPublished ? "published" : "hidden"})`).run();
  revalidatePublicContent();
  revalidatePath("/[locale]", "layout");
  return NextResponse.json({ ok: true }, { headers: privateHeaders });
});

export const DELETE = apiRoute("admin-route-place-delete", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const { id } = await params;
  if (!validId(id)) return NextResponse.json({ ok: false, error: "Place not found." }, { status: 404, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const removed = await db.prepare("DELETE FROM route_places WHERE id = ?").bind(id).run();
  if (!removed.meta.changes) return NextResponse.json({ ok: false, error: "Place not found." }, { status: 404, headers: privateHeaders });
  await db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'route_place_deleted', 'route_place', ?, 'place deleted')").bind(authorization.email, id).run();
  revalidatePublicContent();
  revalidatePath("/[locale]", "layout");
  return NextResponse.json({ ok: true }, { headers: privateHeaders });
});
