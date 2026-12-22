import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { revalidatePublicContent } from "@/lib/content-cache";
import { getDatabase } from "@/lib/db";
import { usableMediaKind } from "@/lib/media-assets";
import { freeId, listPlaces, placeFields, slugify } from "@/lib/routes";

// Places for the planner and the airport express (content editors and owners): the list, and adding one.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

export const GET = apiRoute("admin-route-places-list", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  return NextResponse.json({ ok: true, items: await listPlaces(db) }, { headers: privateHeaders });
});

export const POST = apiRoute("admin-route-places-create", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = placeFields.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check the place." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const p = parsed.data;
  if (p.imageKey !== null && await usableMediaKind(db, p.imageKey) !== "image") {
    return NextResponse.json({ ok: false, error: "Choose a photo that has finished uploading." }, { status: 400, headers: privateHeaders });
  }
  const id = await freeId(db, "route_places", slugify(p.nameEn, p.kind === "planner" ? "place" : "site"));
  await db.batch([
    db.prepare(
      `INSERT INTO route_places (id, kind, name_mn, name_en, latitude, longitude, is_published, order_index, image_key, focal_x, focal_y, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(id, p.kind, p.nameMn, p.nameEn, p.latitude, p.longitude, p.isPublished ? 1 : 0, p.orderIndex, p.imageKey, p.focalX, p.focalY, authorization.email),
    db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'route_place_created', 'route_place', ?, ?)").bind(authorization.email, id, `${p.nameEn} (${p.kind})`),
  ]);
  revalidatePublicContent();
  revalidatePath("/[locale]", "layout");
  return NextResponse.json({ ok: true, id }, { headers: privateHeaders });
});
