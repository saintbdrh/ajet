import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { readBlogPost } from "@/lib/blog";
import { BLOG_ID_PATTERN, blogFields } from "@/lib/blog-types";
import { revalidatePublicContent } from "@/lib/content-cache";
import { getDatabase } from "@/lib/db";
import { usableMediaKind } from "@/lib/media-assets";
import { partnerExists } from "@/lib/partners-store";

// One blog post: edit it (including publishing and hiding it), or delete it. The first publish sets the date shown on the card;
// hiding and publishing again keeps that date. Both writes go to the audit log with the post as it was before.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };
type Context = { params: Promise<{ id: string }> };
// Posts written here have UUID ids; the built-in posts (migration 0036) have readable ones such as "partner-miat".
const idSchema = z.string().regex(BLOG_ID_PATTERN);

export const PATCH = apiRoute("admin-blog-update", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const id = idSchema.safeParse((await params).id);
  const parsed = blogFields.safeParse(await request.json().catch(() => null));
  if (!id.success) return NextResponse.json({ ok: false, error: "Post not found." }, { status: 404, headers: privateHeaders });
  if (!parsed.success) return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check the post." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const p = parsed.data;
  if (p.imageKey !== null && await usableMediaKind(db, p.imageKey) !== "image") {
    return NextResponse.json({ ok: false, error: "Choose a photo that has finished uploading." }, { status: 400, headers: privateHeaders });
  }
  if (p.partnerId !== null && !await partnerExists(db, p.partnerId)) {
    return NextResponse.json({ ok: false, error: "Choose a partner from the list." }, { status: 400, headers: privateHeaders });
  }
  const before = await readBlogPost(db, id.data);
  if (!before) return NextResponse.json({ ok: false, error: "Post not found." }, { status: 404, headers: privateHeaders });
  await db.batch([
    db.prepare(
      `UPDATE blog_posts SET title_mn = ?, title_en = ?, body_mn = ?, body_en = ?, image_key = ?, focal_x = ?, focal_y = ?, alt_mn = ?, alt_en = ?,
         published = ?, published_at = CASE WHEN ? = 1 THEN COALESCE(published_at, CURRENT_TIMESTAMP) ELSE published_at END, partner_id = ?,
         updated_by = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
    ).bind(p.titleMn, p.titleEn, p.bodyMn, p.bodyEn, p.imageKey, p.focalX, p.focalY, p.altMn, p.altEn,
      p.published ? 1 : 0, p.published ? 1 : 0, p.partnerId, authorization.email, id.data),
    db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'blog_post_updated', 'blog_post', ?, ?)")
      .bind(authorization.email, id.data, JSON.stringify({ before, after: p })),
  ]);
  revalidatePublicContent();
  return NextResponse.json({ ok: true, post: await readBlogPost(db, id.data) }, { headers: privateHeaders });
});

export const DELETE = apiRoute("admin-blog-delete", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const id = idSchema.safeParse((await params).id);
  if (!id.success) return NextResponse.json({ ok: false, error: "Post not found." }, { status: 404, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const before = await readBlogPost(db, id.data);
  if (!before) return NextResponse.json({ ok: false, error: "Post not found." }, { status: 404, headers: privateHeaders });
  // The audit row keeps the whole post, so a deleted post can be written again from the log if it was removed by mistake.
  await db.batch([
    db.prepare("DELETE FROM blog_posts WHERE id = ?").bind(id.data),
    db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'blog_post_deleted', 'blog_post', ?, ?)")
      .bind(authorization.email, id.data, JSON.stringify({ before })),
  ]);
  revalidatePublicContent();
  return NextResponse.json({ ok: true }, { headers: privateHeaders });
});
