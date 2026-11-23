import { unstable_cache } from "next/cache";
import { cookies, headers } from "next/headers";
import { authorizeAdmin } from "@/lib/admin";
import { EDIT_MODE_COOKIE } from "@/lib/editor-mode";
import { CONTENT_CACHE_SECONDS, PUBLIC_CONTENT_TAG } from "@/lib/content-cache";
import { getDatabase } from "@/lib/db";
import { effectiveHidden, isLayoutScope, normalizeOrder, type LayoutOrders } from "@/lib/layout-order";

/**
 * The saved order of every reorderable list, read once per cache window like the other public content
 * (lib/content.ts) and refreshed when an editor publishes (revalidatePublicContent). Without a database,
 * or before anything was arranged, it is empty and every page keeps the order written in its code.
 */
export const getLayoutOrders = unstable_cache(async (): Promise<LayoutOrders> => {
  const db = await getDatabase();
  if (!db) return {};
  const result = await db.prepare("SELECT scope, item_ids FROM layout_orders").all<{ scope: string; item_ids: unknown }>();
  const orders: LayoutOrders = {};
  for (const row of result.results) {
    if (isLayoutScope(row.scope) && Array.isArray(row.item_ids)) orders[row.scope] = normalizeOrder(row.item_ids);
  }
  return orders;
}, ["layout-orders"], { tags: [PUBLIC_CONTENT_TAG], revalidate: CONTENT_CACHE_SECONDS });

/** The items hidden in each list (website editor → Sections), cached like the orders. */
export const getLayoutHidden = unstable_cache(async (): Promise<LayoutOrders> => {
  const db = await getDatabase();
  if (!db) return {};
  const result = await db.prepare("SELECT scope, hidden_ids FROM layout_orders WHERE hidden_ids IS NOT NULL").all<{ scope: string; hidden_ids: unknown }>();
  const hidden: LayoutOrders = {};
  for (const row of result.results) {
    if (isLayoutScope(row.scope) && Array.isArray(row.hidden_ids)) hidden[row.scope] = normalizeOrder(row.hidden_ids);
  }
  return hidden;
}, ["layout-hidden"], { tags: [PUBLIC_CONTENT_TAG], revalidate: CONTENT_CACHE_SECONDS });

/**
 * What this request should leave out. Visitors get the hidden items removed; a verified editor previewing the site with
 * the edit-mode cookie gets everything, so a hidden section can be found and shown again (the editor fades it).
 */
export async function getHiddenItems(): Promise<LayoutOrders> {
  try {
    if ((await cookies()).get(EDIT_MODE_COOKIE)?.value === "1" && "email" in await authorizeAdmin(await headers())) return {};
    return effectiveHidden(await getLayoutHidden());
  } catch (error) {
    console.error("[layout] Hidden sections unavailable", error);
    return effectiveHidden({});
  }
}
