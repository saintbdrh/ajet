/** Public pages listed in the sitemap, without the locale prefix. The quote form is left out on purpose. */
export const sitemapPaths = [
  "", "/fleet", "/services", "/services/charter", "/services/catering", "/services/photography", "/services/transfers",
  "/airport-express", "/helipads", "/lounges", "/careers", "/about", "/safety", "/privacy", "/estimate", "/faq",
] as const;

/** Pages with fixed wording (not editable on the Text screen), listed in the sitemap but not in the website editor's page switcher. */
export const extraSitemapPaths = ["/shop", "/work"] as const;

export type SitemapEntry = { url: string; alternates: { languages: { mn: string; en: string } } };

/** One entry per page and language, each pointing at both language versions. Empty without a site address. */
export function sitemapEntries(base: URL | null): SitemapEntry[] {
  if (!base) return [];
  return (["mn", "en"] as const).flatMap((locale) => [...sitemapPaths, ...extraSitemapPaths].map((path) => ({
    url: new URL(`/${locale}${path}`, base).href,
    alternates: { languages: { mn: new URL(`/mn${path}`, base).href, en: new URL(`/en${path}`, base).href } },
  })));
}
