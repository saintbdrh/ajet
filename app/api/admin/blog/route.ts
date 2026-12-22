import { NextResponse } from "next/server";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { listBlogPosts, readBlogPost } from "@/lib/blog";
import { blogFields } from "@/lib/blog-types";
import { revalidatePublicContent } from "@/lib/content-cache";
import { getDatabase } from "@/lib/db";
import { usableMediaKind } from "@/lib/media-assets";
import { partnerExists } from "@/lib/partners-store";

// Blog posts (owners and content editors): every post, and writing a new one. A post may be saved as a draft or published at once;
// published posts appear on the home page and /blog. Each write is recorded in the audit log with what was saved.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

export const GET = apiRoute("admin-blog-list", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  return NextResponse.json({ ok: true, items: await listBlogPosts(db) }, { headers: privateHeaders });
});

export const POST = apiRoute("admin-blog-create", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = blogFields.safeParse(await request.json().catch(() => null));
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
  const id = crypto.randomUUID();
  await db.batch([
    db.prepare(
      `INSERT INTO blog_posts (id, title_mn, title_en, body_mn, body_en, image_key, focal_x, focal_y, alt_mn, alt_en, published, published_at, partner_id, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CASE WHEN ? = 1 THEN CURRENT_TIMESTAMP END, ?, ?, ?)`,
    ).bind(id, p.titleMn, p.titleEn, p.bodyMn, p.bodyEn, p.imageKey, p.focalX, p.focalY, p.altMn, p.altEn,
      p.published ? 1 : 0, p.published ? 1 : 0, p.partnerId, authorization.email, authorization.email),
    db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'blog_post_created', 'blog_post', ?, ?)")
      .bind(authorization.email, id, JSON.stringify({ after: p })),
  ]);
  revalidatePublicContent();
  return NextResponse.json({ ok: true, post: await readBlogPost(db, id) }, { headers: privateHeaders });
});
