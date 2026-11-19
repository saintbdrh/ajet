import { unstable_cache } from "next/cache";
import { CONTENT_CACHE_SECONDS, PUBLIC_CONTENT_TAG } from "@/lib/content-cache";
import { getDatabase } from "@/lib/db";
import { isLayoutScope, normalizeOrder, type LayoutOrders } from "@/lib/layout-order";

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
