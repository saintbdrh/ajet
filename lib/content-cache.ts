import { revalidateTag } from "next/cache";

/**
 * Public pages are rendered per request (`force-dynamic` in app/[locale]/layout.tsx) so a CMS edit
 * never has to wait for a deploy. That is correct, but it also meant one visit ran five database
 * queries — layout copy, photo slots, and the page's own fleet/destination/price loaders.
 *
 * The public content loaders in lib/content.ts are cached under one tag instead: traffic reads from
 * the data cache, and every admin write calls revalidatePublicContent() so the next visit already
 * sees the change. One tag (rather than one per table) keeps invalidation impossible to forget;
 * the extra cache miss on an edit is not worth the risk of a stale page.
 *
 * CONTENT_CACHE_SECONDS is only a safety net for a write path that forgets to invalidate.
 */
export const PUBLIC_CONTENT_TAG = "public-content";
export const CONTENT_CACHE_SECONDS = 300;

export function revalidatePublicContent(): void {
  // "max" serves the stale copy while the new one is fetched, so an editor's save never blocks a
  // visitor on a cold database read.
  revalidateTag(PUBLIC_CONTENT_TAG, "max");
}
