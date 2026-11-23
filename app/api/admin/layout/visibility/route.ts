import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { revalidatePublicContent } from "@/lib/content-cache";
import { getDatabase } from "@/lib/db";
import { defaultHidden, effectiveHidden, isItemId, isLayoutScope, normalizeOrder } from "@/lib/layout-order";

// Hiding and showing sections and cards of the arrangeable lists (owners and content editors), from the website editor.
// A hidden item disappears for visitors; editors previewing the site still see it (faded) so they can show it again.
// The saved order is kept. Every change is written to the audit log with the hidden items before and after.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

const bodySchema = z.object({ scope: z.string(), hidden: z.array(z.string()).max(30) });

export const GET = apiRoute("admin-layout-visibility-read", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const rows = await db.prepare("SELECT scope, hidden_ids FROM layout_orders WHERE hidden_ids IS NOT NULL").all<{ scope: string; hidden_ids: unknown }>();
  // What visitors miss now: an editor's choice per list, or the minimal default where nobody chose (lib/layout-order.ts).
  const hidden = effectiveHidden(Object.fromEntries(rows.results.filter((row) => isLayoutScope(row.scope) && Array.isArray(row.hidden_ids))
    .map((row) => [row.scope, normalizeOrder(row.hidden_ids as unknown[])])));
  return NextResponse.json({ ok: true, hidden }, { headers: privateHeaders });
});

export const PUT = apiRoute("admin-layout-visibility-save", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !isLayoutScope(parsed.data.scope) || !parsed.data.hidden.every(isItemId)) {
    return NextResponse.json({ ok: false, error: "That section cannot be hidden." }, { status: 400, headers: privateHeaders });
  }
  const { scope } = parsed.data;
  const hidden = normalizeOrder(parsed.data.hidden);
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  await db.transaction(async (tx) => {
    const before = await tx.prepare("SELECT hidden_ids FROM layout_orders WHERE scope = ?").bind(scope).first<{ hidden_ids: string[] | null }>();
    await tx.prepare(
      `INSERT INTO layout_orders (scope, hidden_ids, updated_by) VALUES (?, ?::jsonb, ?)
       ON CONFLICT (scope) DO UPDATE SET hidden_ids = EXCLUDED.hidden_ids, updated_by = EXCLUDED.updated_by, updated_at = CURRENT_TIMESTAMP`,
    ).bind(scope, JSON.stringify(hidden), authorization.email).run();
    await tx.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'layout_visibility_saved', 'layout', ?, ?)")
      .bind(authorization.email, scope, JSON.stringify({ before: before?.hidden_ids ?? defaultHidden[scope] ?? [], after: hidden })).run();
  });
  revalidatePublicContent();
  return NextResponse.json({ ok: true, hidden }, { headers: privateHeaders });
});
