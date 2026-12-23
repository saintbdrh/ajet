/** Public pages listed in the sitemap, without the locale prefix. The quote form is left out on purpose. */
export const sitemapPaths = [
  "", "/helipads", "/work", "/about", "/safety", "/privacy", "/estimate", "/faq", "/lounge",
] as const;

/** One page per service of the home page's Services section (lib/charter-services.ts, hasServicePage); a test keeps the two equal. */
export const charterServicePaths = [
  "/services/airport-express", "/services/air-ambulance", "/services/photo-film", "/services/scenic-tour",
  "/services/special-events", "/services/resort-transfers", "/services/hunting",
] as const;

/** Pages with fixed wording (not editable on the Text screen), listed in the sitemap but not in the website editor's page switcher. */
export const extraSitemapPaths = ["/shop", "/work", "/services", ...charterServicePaths] as const;

export type SitemapEntry = { url: string; alternates: { languages: { mn: string; en: string; "zh-Hans": string } } };

/** One entry per page and language, each pointing at both language versions. Empty without a site address. */
export function sitemapEntries(base: URL | null): SitemapEntry[] {
  if (!base) return [];
  return (["mn", "en", "zh"] as const).flatMap((locale) => [...sitemapPaths, ...extraSitemapPaths].map((path) => ({
    url: new URL(`/${locale}${path}`, base).href,
    alternates: { languages: { mn: new URL(`/mn${path}`, base).href, en: new URL(`/en${path}`, base).href, "zh-Hans": new URL(`/zh${path}`, base).href } },
  })));
}
