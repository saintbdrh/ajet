import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { revalidatePublicContent } from "@/lib/content-cache";
import { getDatabase } from "@/lib/db";
import { sitemapPaths } from "@/lib/sitemap-paths";

// Search titles and descriptions per public page and language (owners and content editors). Blank fields mean the page
// keeps its own text. Each save is recorded in the audit log with the old and new values.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

const bodySchema = z.object({
  path: z.enum(sitemapPaths),
  locale: z.enum(["mn", "en"]),
  title: z.string().trim().max(120),
  description: z.string().trim().max(320),
});

export const GET = apiRoute("admin-seo-list", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const rows = await db.prepare("SELECT path, locale, title, description, updated_by, updated_at FROM page_seo").all();
  return NextResponse.json({ ok: true, paths: sitemapPaths, items: rows.results }, { headers: privateHeaders });
});

export const PUT = apiRoute("admin-seo-save", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Titles may be 120 characters and descriptions 320." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const { path, locale, title, description } = parsed.data;
  await db.transaction(async (tx) => {
    const before = await tx.prepare("SELECT title, description FROM page_seo WHERE path = ? AND locale = ?").bind(path, locale).first<{ title: string; description: string }>();
    if (!title && !description) {
      await tx.prepare("DELETE FROM page_seo WHERE path = ? AND locale = ?").bind(path, locale).run();
    } else {
      await tx.prepare(
        `INSERT INTO page_seo (path, locale, title, description, updated_by) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (path, locale) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, updated_by = EXCLUDED.updated_by, updated_at = CURRENT_TIMESTAMP`,
      ).bind(path, locale, title, description, authorization.email).run();
    }
    await tx.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'seo_saved', 'page', ?, ?)")
      .bind(authorization.email, `/${locale}${path}`, JSON.stringify({ before: before ?? null, after: { title, description } })).run();
  });
  revalidatePublicContent();
  return NextResponse.json({ ok: true }, { headers: privateHeaders });
});
