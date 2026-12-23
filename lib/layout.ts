import { unstable_cache } from "next/cache";
import { cookies, headers } from "next/headers";
import { authorizeAdmin } from "@/lib/admin";
import { hasRole } from "@/lib/admin-dev";
import { EDIT_MODE_COOKIE } from "@/lib/editor-mode";
import { CONTENT_CACHE_SECONDS, PUBLIC_CONTENT_TAG } from "@/lib/content-cache";
import { getDatabase } from "@/lib/db";
import { effectiveHidden, isLayoutScope, normalizeOrder, type LayoutOrders } from "@/lib/layout-order";

// The saved order and the hidden items of each arrangeable list (table layout_orders, migrations 0012 and 0020), for the public pages.
// Without a database, before the table exists, or before anything was arranged, both are empty and every page keeps the order and
// sections written in its code.

type Row = { scope: string; item_ids: unknown; hidden_ids: unknown };

const readRows = async (): Promise<Row[]> => {
  const db = await getDatabase();
  if (!db) return [];
  try {
    return (await db.prepare("SELECT scope, item_ids, hidden_ids FROM layout_orders").all<Row>()).results;
  } catch (error) {
    if ((error as { code?: string })?.code === "42P01") return [];
    throw error;
  }
};

/** Each list's saved order and hidden items, read once per cache window and refreshed when an editor saves (revalidatePublicContent). */
const getLayoutRows = unstable_cache(async (): Promise<{ orders: LayoutOrders; hidden: LayoutOrders }> => {
  const orders: LayoutOrders = {};
  const hidden: LayoutOrders = {};
  for (const row of await readRows()) {
    if (!isLayoutScope(row.scope)) continue;
    if (Array.isArray(row.item_ids)) orders[row.scope] = normalizeOrder(row.item_ids);
    if (Array.isArray(row.hidden_ids)) hidden[row.scope] = normalizeOrder(row.hidden_ids);
  }
  return { orders, hidden };
}, ["layout-orders"], { tags: [PUBLIC_CONTENT_TAG], revalidate: CONTENT_CACHE_SECONDS });

/**
 * The order and the hidden items for this request. Visitors get the hidden items left out; a content editor previewing the site with the
 * edit-mode cookie gets everything, so a hidden section can be found and shown again (the website editor fades it).
 */
export async function getLayout(): Promise<{ orders: LayoutOrders; hidden: LayoutOrders }> {
  try {
    const { orders, hidden } = await getLayoutRows();
    if ((await cookies()).get(EDIT_MODE_COOKIE)?.value === "1") {
      const authorization = await authorizeAdmin(await headers());
      if ("email" in authorization && hasRole(authorization, "content_editor")) return { orders, hidden: {} };
    }
    return { orders, hidden: effectiveHidden(hidden) };
  } catch (error) {
    console.error("[layout] Saved order and hidden sections unavailable", error);
    return { orders: {}, hidden: effectiveHidden({}) };
  }
}

/** What visitors miss in each list now, also for an editor (the on-site editor fades these and can show them again). */
export async function getSavedHidden(): Promise<LayoutOrders> {
  try { return effectiveHidden((await getLayoutRows()).hidden); } catch { return effectiveHidden({}); }
}
