import { NextResponse } from "next/server";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { revalidatePublicContent } from "@/lib/content-cache";
import { getDatabase } from "@/lib/db";
import { bannerFields, readBanner } from "@/lib/site-banner";

// The announcement banner (owners and content editors): read it, and save it (text in both languages, an optional link,
// on/off and optional start and end). Saving is recorded in the audit log with the old and new values.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

export const GET = apiRoute("admin-banner-read", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  return NextResponse.json({ ok: true, banner: await readBanner(db) }, { headers: privateHeaders });
});

export const PUT = apiRoute("admin-banner-save", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = bannerFields.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check the banner." }, { status: 400, headers: privateHeaders });
  }
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const b = parsed.data;
  await db.transaction(async (tx) => {
    const before = await readBanner(tx);
    await tx.prepare(
      `INSERT INTO site_banner (id, active, text_mn, text_en, link_url, link_mn, link_en, starts_at, ends_at, updated_by, updated_at)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT (id) DO UPDATE SET active = EXCLUDED.active, text_mn = EXCLUDED.text_mn, text_en = EXCLUDED.text_en, link_url = EXCLUDED.link_url,
         link_mn = EXCLUDED.link_mn, link_en = EXCLUDED.link_en, starts_at = EXCLUDED.starts_at, ends_at = EXCLUDED.ends_at,
         updated_by = EXCLUDED.updated_by, updated_at = CURRENT_TIMESTAMP`,
    ).bind(b.active ? 1 : 0, b.textMn, b.textEn, b.linkUrl, b.linkMn, b.linkEn, b.startsAt, b.endsAt, authorization.email).run();
    await tx.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'banner_saved', 'banner', '1', ?)")
      .bind(authorization.email, JSON.stringify({ before, after: b })).run();
  });
  revalidatePublicContent();
  return NextResponse.json({ ok: true, banner: await readBanner(db) }, { headers: privateHeaders });
});
