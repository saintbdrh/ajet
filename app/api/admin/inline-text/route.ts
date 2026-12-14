import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiRoute } from "@/lib/api-route";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { isCharterServiceId } from "@/lib/charter-services";
import { listServicesForAdmin, serviceContentSchema, serviceMediaProblem } from "@/lib/charter-services-store";
import { contentRevisionStatement } from "@/lib/content-revisions";
import { revalidatePublicContent } from "@/lib/content-cache";
import { getDatabase } from "@/lib/db";

export const runtime = "nodejs";

const locale = z.enum(["mn", "en"]);
const id = z.string().regex(/^[a-z0-9][a-z0-9-]{1,79}$/);
const inlineTextSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("service"), id, locale, value: z.string().trim().min(1).max(120) }).strict(),
  z.object({ type: z.literal("aircraft"), id, value: z.string().trim().min(2).max(100) }).strict(),
  z.object({ type: z.literal("destination"), id, locale, value: z.string().trim().min(2).max(100) }).strict(),
  z.object({ type: z.literal("route-place"), id: z.string().regex(/^[a-z0-9][a-z0-9-]{1,39}$/), locale, value: z.string().trim().min(1).max(120) }).strict(),
]);
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

export const PATCH = apiRoute("admin-inline-text-update", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = inlineTextSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check the text." }, { status: 400, headers: privateHeaders });
  }
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const item = parsed.data;

  if (item.type === "service") {
    if (!isCharterServiceId(item.id)) return NextResponse.json({ ok: false, error: "Service not found." }, { status: 404, headers: privateHeaders });
    const current = (await listServicesForAdmin(db)).find((service) => service.id === item.id);
    if (!current) return NextResponse.json({ ok: false, error: "Service not found." }, { status: 404, headers: privateHeaders });
    const content = serviceContentSchema.safeParse({
      ...current.content,
      title: { ...current.content.title, [item.locale]: item.value },
    });
    if (!content.success) return NextResponse.json({ ok: false, error: "Could not validate the service name." }, { status: 400, headers: privateHeaders });
    const mediaProblem = await serviceMediaProblem(db, content.data);
    if (mediaProblem) return NextResponse.json({ ok: false, error: mediaProblem }, { status: 400, headers: privateHeaders });
    const results = await db.batch([
      db.prepare(
        `INSERT INTO charter_services (id, content, published, sort_order, updated_by) VALUES (?, ?::jsonb, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET content = excluded.content, published = excluded.published,
           updated_by = excluded.updated_by, updated_at = CURRENT_TIMESTAMP`,
      ).bind(item.id, JSON.stringify(content.data), current.published ? 1 : 0, current.sortOrder, authorization.email),
      db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'service_updated', 'charter_service', ?, ?)")
        .bind(authorization.email, item.id, JSON.stringify({
          before: { title: current.content.title },
          after: { title: content.data.title },
          source: "live_editor",
        })),
    ]);
    if (results.some((result) => !result.success)) {
      console.error("[admin] Could not update service name.", results);
      return NextResponse.json({ ok: false, error: "Could not save the service name." }, { status: 500, headers: privateHeaders });
    }
    revalidatePublicContent();
    revalidatePath("/[locale]/services/[service]", "page");
    revalidatePath("/[locale]", "layout");
    return NextResponse.json({ ok: true }, { headers: privateHeaders });
  }

  if (item.type === "aircraft") {
    const before = await db.prepare(
      `SELECT aircraft.*, display.focal_x, display.focal_y, display.alt_mn, display.alt_en
       FROM aircraft LEFT JOIN aircraft_display display ON display.aircraft_id = aircraft.id WHERE aircraft.id = ?`,
    ).bind(item.id).first<Record<string, unknown>>();
    if (!before) return NextResponse.json({ ok: false, error: "Aircraft not found." }, { status: 404, headers: privateHeaders });
    const after = { ...before, name: item.value };
    const results = await db.batch([
      db.prepare("UPDATE aircraft SET name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(item.value, item.id),
      contentRevisionStatement(db, "aircraft", item.id, before, after, authorization.email),
    ]);
    if (results.some((result) => !result.success)) {
      console.error("[admin] Could not update aircraft name.", results);
      return NextResponse.json({ ok: false, error: "Could not save the aircraft name." }, { status: 500, headers: privateHeaders });
    }
    revalidatePublicContent();
    revalidatePath("/[locale]/fleet", "page");
    revalidatePath("/[locale]", "page");
    return NextResponse.json({ ok: true }, { headers: privateHeaders });
  }

  if (item.type === "destination") {
    const before = await db.prepare(
      `SELECT destinations.*, display.focal_x, display.focal_y, display.alt_mn, display.alt_en
       FROM destinations LEFT JOIN destination_display display ON display.destination_id = destinations.id
       WHERE destinations.id = ?`,
    ).bind(item.id).first<Record<string, unknown>>();
    if (!before) return NextResponse.json({ ok: false, error: "Destination not found." }, { status: 404, headers: privateHeaders });
    const column = item.locale === "mn" ? "name_mn" : "name_en";
    const after = { ...before, [column]: item.value };
    const results = await db.batch([
      db.prepare(`UPDATE destinations SET ${column} = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`).bind(item.value, item.id),
      contentRevisionStatement(db, "destination", item.id, before, after, authorization.email),
    ]);
    if (results.some((result) => !result.success)) {
      console.error("[admin] Could not update destination name.", results);
      return NextResponse.json({ ok: false, error: "Could not save the destination name." }, { status: 500, headers: privateHeaders });
    }
    revalidatePublicContent();
    revalidatePath("/[locale]/estimate", "page");
    revalidatePath("/[locale]", "page");
    return NextResponse.json({ ok: true }, { headers: privateHeaders });
  }

  const column = item.locale === "mn" ? "name_mn" : "name_en";
  const before = await db.prepare("SELECT name_mn, name_en FROM route_places WHERE id = ?").bind(item.id)
    .first<{ name_mn: string; name_en: string }>();
  if (!before) return NextResponse.json({ ok: false, error: "Place not found." }, { status: 404, headers: privateHeaders });
  const after = { ...before, [column]: item.value };
  const results = await db.batch([
    db.prepare(`UPDATE route_places SET ${column} = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
      .bind(item.value, authorization.email, item.id),
    db.prepare(
      "INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'route_place_updated', 'route_place', ?, ?)",
    ).bind(authorization.email, item.id, JSON.stringify({ before, after, source: "live_editor" })),
  ]);
  if (results.some((result) => !result.success)) {
    console.error("[admin] Could not update or audit place name.", results);
    return NextResponse.json({ ok: false, error: "Could not save the place name." }, { status: 500, headers: privateHeaders });
  }
  revalidatePublicContent();
  revalidatePath("/[locale]", "layout");
  return NextResponse.json({ ok: true }, { headers: privateHeaders });
});
