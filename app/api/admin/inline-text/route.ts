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
import { BLOG_TEXT_PATH, CARD_TEXT_PATH, SERVICE_TEXT_PATH, setLocalized, splitPath, replaceParagraph } from "@/lib/record-text";
import { checkCardContent, writeHomeCard } from "@/lib/home-cards-store";
import { isHomeCardId, type HomeCardList } from "@/lib/home-cards";
import { BLOG_BODY_MAX, BLOG_ID_PATTERN, BLOG_TITLE_MAX } from "@/lib/blog-types";
import { readBlogPost } from "@/lib/blog";

export const runtime = "nodejs";

const locale = z.enum(["mn", "en"]);
const id = z.string().regex(/^[a-z0-9][a-z0-9-]{1,79}$/);
// One wording of a record, typed on the page in the on-site editor. A service's or card's text is named by its path (lib/record-text.ts);
// the record's own checks (serviceContentSchema, the card schemas, the blog limits) decide how long it may be.
const inlineTextSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("service"), id, locale, path: z.string().regex(SERVICE_TEXT_PATH).optional(), value: z.string().trim().min(1).max(2500) }).strict(),
  z.object({ type: z.literal("card"), id: z.string().refine(isHomeCardId), path: z.string().regex(CARD_TEXT_PATH), locale: locale.optional(), value: z.string().trim().min(1).max(1500) }).strict(),
  z.object({ type: z.literal("blog"), id: z.string().regex(BLOG_ID_PATTERN), locale, path: z.string().regex(BLOG_TEXT_PATH), value: z.string().trim().min(1).max(BLOG_BODY_MAX) }).strict(),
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
    const path = item.path ?? "title";
    const changed = setLocalized(current.content, path, item.locale, item.value);
    if (!changed) return NextResponse.json({ ok: false, error: "That text is no longer on the service. Reload the page." }, { status: 409, headers: privateHeaders });
    const content = serviceContentSchema.safeParse(changed);
    if (!content.success) {
      const issue = content.error.issues[0];
      return NextResponse.json({ ok: false, error: issue?.message ? `${issue.path.join(" › ")}: ${issue.message}` : "Could not validate the service text." }, { status: 400, headers: privateHeaders });
    }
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
          path,
          before: current.content,
          after: content.data,
          source: "live_editor",
        })),
    ]);
    if (results.some((result) => !result.success)) {
      console.error("[admin] Could not update service text.", results);
      return NextResponse.json({ ok: false, error: "Could not save the service text." }, { status: 500, headers: privateHeaders });
    }
    revalidatePublicContent();
    revalidatePath("/[locale]/services/[service]", "page");
    revalidatePath("/[locale]", "layout");
    return NextResponse.json({ ok: true }, { headers: privateHeaders });
  }

  if (item.type === "card") {
    const current = await db.prepare("SELECT list, content FROM home_cards WHERE id = ?").bind(item.id).first<{ list: HomeCardList; content: Record<string, unknown> }>();
    if (!current) return NextResponse.json({ ok: false, error: "Card not found." }, { status: 404, headers: privateHeaders });
    let changed: unknown;
    if (item.path === "value") changed = { ...current.content, value: item.value };
    else if (item.locale) changed = setLocalized(current.content, item.path, item.locale, item.value);
    if (!changed) return NextResponse.json({ ok: false, error: "That text is no longer on the card. Reload the page." }, { status: 409, headers: privateHeaders });
    const checked = await checkCardContent(current.list, changed);
    if ("error" in checked) return NextResponse.json({ ok: false, error: checked.error }, { status: 400, headers: privateHeaders });
    await db.transaction((tx) => writeHomeCard(tx, item.id, { list: current.list, content: checked.content }, authorization.email, "home_card_saved"));
    revalidatePublicContent();
    revalidatePath("/[locale]", "page");
    return NextResponse.json({ ok: true }, { headers: privateHeaders });
  }

  if (item.type === "blog") {
    const before = await readBlogPost(db, item.id);
    if (!before) return NextResponse.json({ ok: false, error: "Post not found." }, { status: 404, headers: privateHeaders });
    const { segments, paragraph } = splitPath(item.path);
    const column = `${segments[0]}_${item.locale}` as "title_mn" | "title_en" | "body_mn" | "body_en";
    const field = `${segments[0]}${item.locale === "mn" ? "Mn" : "En"}` as "titleMn" | "titleEn" | "bodyMn" | "bodyEn";
    const next = replaceParagraph(before[field] ?? "", paragraph, item.value);
    if (next === null) return NextResponse.json({ ok: false, error: "That paragraph is no longer in the post. Reload the page." }, { status: 409, headers: privateHeaders });
    if (next.length > (segments[0] === "title" ? BLOG_TITLE_MAX : BLOG_BODY_MAX)) {
      return NextResponse.json({ ok: false, error: "The text is too long." }, { status: 400, headers: privateHeaders });
    }
    await db.batch([
      db.prepare(`UPDATE blog_posts SET ${column} = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`).bind(next, authorization.email, item.id),
      db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'blog_post_updated', 'blog_post', ?, ?)")
        .bind(authorization.email, item.id, JSON.stringify({ before, after: { ...before, [field]: next }, source: "live_editor" })),
    ]);
    revalidatePublicContent();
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
