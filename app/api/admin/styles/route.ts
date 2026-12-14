import { NextResponse } from "next/server";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { revalidatePublicContent } from "@/lib/content-cache";
import { elementStyleBatchSchema } from "@/lib/element-styles";
import { getElementStyles } from "@/lib/content";
import { getDatabase } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

export const GET = apiRoute("admin-element-styles-read", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  return NextResponse.json({ ok: true, rules: await getElementStyles() }, { headers: privateHeaders });
});

export const PUT = apiRoute("admin-element-styles-save", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = elementStyleBatchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Send valid element styles." }, { status: 400, headers: privateHeaders });
  }
  const changes = parsed.data.changes;
  const targets = new Set<string>();
  for (const change of changes) {
    const expectedKind = change.target.startsWith("text:") ? "text" : change.target.startsWith("photo:") ? "image" : null;
    const key = `${change.page}\u0000${change.target}`;
    if (!expectedKind || (change.style && change.style.kind !== expectedKind) || targets.has(key)) {
      return NextResponse.json({ ok: false, error: "That element style cannot be saved." }, { status: 400, headers: privateHeaders });
    }
    targets.add(key);
  }

  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });

  await db.transaction(async (tx) => {
    for (const change of changes) {
      const before = await tx.prepare("SELECT style FROM element_styles WHERE page = ? AND target = ?")
        .bind(change.page, change.target).first<{ style: unknown }>();
      if (change.style === null) {
        await tx.prepare("DELETE FROM element_styles WHERE page = ? AND target = ?").bind(change.page, change.target).run();
      } else {
        await tx.prepare(
          `INSERT INTO element_styles (page, target, style, updated_by) VALUES (?, ?, ?::jsonb, ?)
           ON CONFLICT (page, target) DO UPDATE SET style = EXCLUDED.style, updated_by = EXCLUDED.updated_by, updated_at = CURRENT_TIMESTAMP`,
        ).bind(change.page, change.target, JSON.stringify(change.style), authorization.email).run();
      }
      await tx.prepare(
        "INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, ?, 'element_style', ?, ?)",
      ).bind(
        authorization.email,
        change.style === null ? "element_style_reset" : "element_style_saved",
        `${change.page}:${change.target}`,
        JSON.stringify({ before: before?.style ?? null, after: change.style }),
      ).run();
    }
  });
  revalidatePublicContent();
  return NextResponse.json({ ok: true, saved: changes.length }, { headers: privateHeaders });
});
