import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { charterServices } from "@/lib/charter-services";
import { listServicesForAdmin } from "@/lib/charter-services-store";
import { revalidatePublicContent } from "@/lib/content-cache";
import { getDatabase } from "@/lib/db";

// Services (owners and content editors): the eight services with their saved versions, and the order they are shown in.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };
const ids = charterServices.map((service) => service.id);
const orderSchema = z.object({ order: z.array(z.string()).refine((list) => list.length === ids.length && ids.every((id) => list.includes(id)), "Every service must be listed once.") });

export const GET = apiRoute("admin-services-list", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  return NextResponse.json({ ok: true, items: await listServicesForAdmin(db) }, { headers: privateHeaders });
});

/** Saves the order of the whole list (each service's place). The services' wording is not touched. */
export const PUT = apiRoute("admin-services-order", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = orderSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check the order." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const before = (await listServicesForAdmin(db)).map((item) => item.id);
  await db.batch([
    ...parsed.data.order.map((id, index) => db.prepare(
      `INSERT INTO charter_services (id, sort_order, updated_by) VALUES (?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET sort_order = excluded.sort_order, updated_by = excluded.updated_by, updated_at = CURRENT_TIMESTAMP`,
    ).bind(id, index, authorization.email)),
    db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'services_reordered', 'charter_service', '', ?)")
      .bind(authorization.email, JSON.stringify({ before, after: parsed.data.order })),
  ]);
  revalidatePublicContent();
  return NextResponse.json({ ok: true, items: await listServicesForAdmin(db) }, { headers: privateHeaders });
});
