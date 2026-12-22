import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { revalidatePublicContent } from "@/lib/content-cache";
import { getDatabase } from "@/lib/db";
import { listPlaces } from "@/lib/routes";

// PUT /api/admin/route-order: the order of one kind of place (Routes screen arrows): every place of that kind, first to last. It sets order_index, which the home
// page's Helipads cards, the airport flight's list and the planner follow.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };
const orderSchema = z.object({
  kind: z.enum(["planner", "landing_site"]),
  ids: z.array(z.string().regex(/^[a-z0-9][a-z0-9-]{1,39}$/)).min(1).max(200).refine((ids) => new Set(ids).size === ids.length, "Each place once."),
});

export const PUT = apiRoute("admin-route-places-order", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = orderSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Send every place of one kind, in order." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const { kind, ids } = parsed.data;
  const current = (await listPlaces(db)).filter((place) => place.kind === kind).map((place) => place.id);
  if (current.length !== ids.length || !ids.every((id) => current.includes(id))) {
    return NextResponse.json({ ok: false, error: "The places changed meanwhile. Reload and try again." }, { status: 409, headers: privateHeaders });
  }
  await db.batch([
    ...ids.map((id, index) => db.prepare("UPDATE route_places SET order_index = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND kind = ?")
      .bind((index + 1) * 10, authorization.email, id, kind)),
    db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'route_places_ordered', 'route_place', ?, ?)")
      .bind(authorization.email, kind, JSON.stringify({ before: current, after: ids })),
  ]);
  revalidatePublicContent();
  revalidatePath("/[locale]", "layout");
  return NextResponse.json({ ok: true, items: await listPlaces(db) }, { headers: privateHeaders });
});
