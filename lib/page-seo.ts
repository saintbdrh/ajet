import { unstable_cache } from "next/cache";
import { CONTENT_CACHE_SECONDS, PUBLIC_CONTENT_TAG } from "@/lib/content-cache";
import { getDatabase } from "@/lib/db";
import type { Locale } from "@/lib/i18n";

/**
 * Search titles and descriptions staff set per page and language (admin SEO screen, table page_seo). Read once per cache
 * window like the other public content and refreshed on save. Blank fields mean "use the page's own text"; without a
 * database there are no overrides.
 */
export type PageSeo = { title: string; description: string };

export const getPageSeoOverrides = unstable_cache(async (): Promise<Record<string, PageSeo>> => {
  const db = await getDatabase();
  if (!db) return {};
  const rows = await db.prepare("SELECT path, locale, title, description FROM page_seo").all<{ path: string; locale: string; title: string; description: string }>();
  return Object.fromEntries(rows.results.map((row) => [`${row.locale}:${row.path}`, { title: row.title.trim(), description: row.description.trim() }]));
}, ["page-seo"], { tags: [PUBLIC_CONTENT_TAG], revalidate: CONTENT_CACHE_SECONDS });

export async function pageSeoOverride(locale: Locale, path: string): Promise<PageSeo | null> {
  try {
    return (await getPageSeoOverrides())[`${locale}:${path}`] ?? null;
  } catch (error) {
    // A page must still render if the overrides cannot be read.
    console.error("[seo] Page overrides unavailable", error);
    return null;
  }
}
