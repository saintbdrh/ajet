import type { Metadata } from "next";
import { getSiteText } from "@/lib/content";
import { BRAND, isLocale, type Locale } from "@/lib/i18n";
import { pageSeoOverride } from "@/lib/page-seo";
import { publicSiteUrl } from "@/lib/site-url";

/** The picture shown when a link to any page is shared: the EC145 on the lakeshore (client, 22 December 2026), cut from
    ec145-lakeshore-rocks.webp to 1200x630. A JPEG, because some apps do not preview WebP. */
export const OG_IMAGE = {
  url: "/img/ajet-share.jpg",
  width: 1200,
  height: 630,
  alt: "The A-JET EC145 helicopter on a rocky lakeshore in Mongolia",
};

export const ogLocale = (locale: Locale) => (locale === "mn" ? "mn_MN" : locale === "zh" ? "zh_CN" : "en_US");

const localePath = (locale: Locale, path: string) => `/${locale}${path}`;

/**
 * Adds canonical, language alternates and Open Graph data to one public page.
 * Inactive until PUBLIC_SITE_URL is configured (same rule as the sitemap and
 * robots), so no domain is ever invented. `path` is the page path without the
 * locale prefix, e.g. "/fleet" or "" for the home page.
 */
export async function withSeo(localeParam: string, path: string, page: Metadata = {}): Promise<Metadata> {
  if (!isLocale(localeParam)) return page;
  // A title or description set on the admin SEO screen replaces the page's own (blank keeps it).
  const override = await pageSeoOverride(localeParam, path);
  const base: Metadata = {
    ...page,
    ...(override?.title ? { title: override.title } : {}),
    ...(override?.description ? { description: override.description } : {}),
  };
  if (!publicSiteUrl()) return base;
  const locale = localeParam;
  const site = await getSiteText(locale);
  const title = typeof base.title === "string" && base.title
    ? `${base.title} | ${BRAND}`
    : `${BRAND} \u2014 ${site.siteTitle}`;
  const description = typeof base.description === "string" && base.description
    ? base.description
    : site.siteDescription;
  return {
    ...base,
    alternates: {
      canonical: localePath(locale, path),
      languages: {
        mn: localePath("mn", path),
        en: localePath("en", path),
        "zh-Hans": localePath("zh", path),
        "x-default": localePath("mn", path),
      },
    },
    openGraph: {
      type: "website",
      siteName: "A-JET Aviation",
      locale: ogLocale(locale),
      url: localePath(locale, path),
      title,
      description,
      images: [OG_IMAGE],
    },
  };
}

/** Organization + WebSite structured data. Needs the configured site URL. */
export function organizationJsonLd(locale: Locale, contact: { phone?: string; email?: string }) {
  const site = publicSiteUrl();
  if (!site) return null;
  const origin = site.origin;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${origin}/#organization`,
        name: BRAND,
        url: origin,
        logo: `${origin}/img/brand/ajet-logo.svg`,
        areaServed: "Mongolia",
        ...(contact.phone ? { telephone: contact.phone } : {}),
        ...(contact.email ? { email: contact.email } : {}),
      },
      {
        "@type": "WebSite",
        name: BRAND,
        url: origin,
        inLanguage: locale,
        publisher: { "@id": `${origin}/#organization` },
      },
    ],
  };
}

/** FAQPage structured data built from the exact questions shown on the page. */
export function faqJsonLd(items: ReadonlyArray<ReadonlyArray<string>>) {
  if (items.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map(([question, answer]) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

/** Service structured data from the page's own name and description. No prices or claims added. */
export function serviceJsonLd(locale: Locale, name: string, description: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name,
    description,
    inLanguage: locale,
    areaServed: "Mongolia",
    provider: { "@type": "Organization", name: BRAND },
  };
}