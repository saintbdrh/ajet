import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { charterServices, isCharterServiceId } from "@/lib/charter-services";
import { listServicesForAdmin, serviceContentSchema, serviceMediaProblem } from "@/lib/charter-services-store";
import { revalidatePublicContent } from "@/lib/content-cache";
import { getDatabase } from "@/lib/db";

// One service: save an editor's version (wording, photo or film, gallery, facts, lists, page text) and whether it is shown, or
// reset it to the built-in wording (DELETE; its place and shown/hidden stay). Both go to the audit log with the version before.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };
type Context = { params: Promise<{ id: string }> };
const saveSchema = z.object({ content: serviceContentSchema, published: z.boolean() });

export const PUT = apiRoute("admin-service-save", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const { id } = await params;
  if (!isCharterServiceId(id)) return NextResponse.json({ ok: false, error: "Service not found." }, { status: 404, headers: privateHeaders });
  const parsed = saveSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const where = issue?.path.join(" › ");
    return NextResponse.json({ ok: false, error: issue ? `${where ? `${where}: ` : ""}${issue.message}` : "Check the service." }, { status: 400, headers: privateHeaders });
  }
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const problem = await serviceMediaProblem(db, parsed.data.content);
  if (problem) return NextResponse.json({ ok: false, error: problem }, { status: 400, headers: privateHeaders });
  const before = (await listServicesForAdmin(db)).find((item) => item.id === id);
  const defaultOrder = charterServices.findIndex((service) => service.id === id);
  await db.batch([
    db.prepare(
      `INSERT INTO charter_services (id, content, published, sort_order, updated_by) VALUES (?, ?::jsonb, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET content = excluded.content, published = excluded.published,
         updated_by = excluded.updated_by, updated_at = CURRENT_TIMESTAMP`,
    ).bind(id, JSON.stringify(parsed.data.content), parsed.data.published ? 1 : 0, before?.sortOrder ?? defaultOrder, authorization.email),
    db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'service_updated', 'charter_service', ?, ?)")
      .bind(authorization.email, id, JSON.stringify({ before: before && { content: before.content, published: before.published }, after: parsed.data })),
  ]);
  revalidatePublicContent();
  return NextResponse.json({ ok: true, items: await listServicesForAdmin(db) }, { headers: privateHeaders });
});

export const DELETE = apiRoute("admin-service-reset", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const { id } = await params;
  if (!isCharterServiceId(id)) return NextResponse.json({ ok: false, error: "Service not found." }, { status: 404, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const before = (await listServicesForAdmin(db)).find((item) => item.id === id);
  // The audit row keeps the edited version, so it can be written again from the log if it was reset by mistake.
  await db.batch([
    db.prepare("UPDATE charter_services SET content = NULL, updated_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(authorization.email, id),
    db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'service_reset', 'charter_service', ?, ?)")
      .bind(authorization.email, id, JSON.stringify({ before: before?.edited ? before.content : null })),
  ]);
  revalidatePublicContent();
  return NextResponse.json({ ok: true, items: await listServicesForAdmin(db) }, { headers: privateHeaders });
});
