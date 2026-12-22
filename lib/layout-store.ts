import type { Database } from "@/lib/db";
import { contentRevisionStatement } from "@/lib/content-revisions";
import { normalizeOrder, type LayoutScope } from "@/lib/layout-order";

// Saving one arrangeable list (table layout_orders) from the admin: the order, the hidden items, or both. Every save is one change in the
// content history (entity "layout", id = the scope, migration 0057), so the History button on the website editor can put an earlier
// arrangement back, and one line in the audit log. Run it inside db.transaction so the row, the revision and the log line go together.

/** A list as it is saved. `hidden: null` means nobody chose yet (the default in lib/layout-order.ts applies). No row at all is `null`. */
export type LayoutSnapshot = { order: string[]; hidden: string[] | null };

type Row = { item_ids: unknown; hidden_ids: unknown };

export async function readLayout(db: Database, scope: LayoutScope): Promise<LayoutSnapshot | null> {
  const row = await db.prepare("SELECT item_ids, hidden_ids FROM layout_orders WHERE scope = ?").bind(scope).first<Row>();
  if (!row) return null;
  return {
    order: Array.isArray(row.item_ids) ? normalizeOrder(row.item_ids) : [],
    hidden: Array.isArray(row.hidden_ids) ? normalizeOrder(row.hidden_ids) : null,
  };
}

/**
 * Writes `change` over the list's saved state (a field left out keeps its saved value) and records the change. `null` for the whole
 * list removes its row, which brings back the order and sections written in the page's code. Returns the state before and after.
 */
export async function writeLayout(
  tx: Database,
  scope: LayoutScope,
  change: Partial<LayoutSnapshot> | null,
  actor: string,
  action: "layout_order_saved" | "layout_visibility_saved" | "layout_restored",
): Promise<{ before: LayoutSnapshot | null; after: LayoutSnapshot | null }> {
  const before = await readLayout(tx, scope);
  const after: LayoutSnapshot | null = change === null ? null : {
    order: change.order ?? before?.order ?? [],
    hidden: change.hidden !== undefined ? change.hidden : before?.hidden ?? null,
  };
  if (after === null) {
    await tx.prepare("DELETE FROM layout_orders WHERE scope = ?").bind(scope).run();
  } else {
    await tx.prepare(
      `INSERT INTO layout_orders (scope, item_ids, hidden_ids, updated_by) VALUES (?, ?::jsonb, ?::jsonb, ?)
       ON CONFLICT (scope) DO UPDATE SET item_ids = EXCLUDED.item_ids, hidden_ids = EXCLUDED.hidden_ids,
         updated_by = EXCLUDED.updated_by, updated_at = CURRENT_TIMESTAMP`,
    ).bind(scope, JSON.stringify(after.order), after.hidden === null ? null : JSON.stringify(after.hidden), actor).run();
  }
  await contentRevisionStatement(tx, "layout", scope, before, after, actor).run();
  await tx.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, ?, 'layout', ?, ?)")
    .bind(actor, action, scope, JSON.stringify({ before, after })).run();
  return { before, after };
}
