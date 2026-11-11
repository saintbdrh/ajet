import { publicSiteUrl } from "@/lib/site-url";
import JsonLd from "@/components/JsonLd";
import { OG_IMAGE, ogLocale, organizationJsonLd } from "@/lib/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { manrope } from "@/lib/fonts";
import "@fontsource/noto-serif/500.css";
import "../tokens.css";
import "../globals.css";
import "../site.css";
import "../brand.css";
import "../experience.css";
import "../journey.css";
import "../immersive-hero.css";
import "../planner.css";
import "../signature.css";
import "../homepage.css";
import "../flight-scene.css";
import "../public-glass.css";
import "../studio-return.css";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import ScrollMotion from "@/components/ScrollMotion";
import { BRAND, isLocale, locales, t } from "@/lib/i18n";
import { getMediaSlots, getSiteCopy } from "@/lib/content";

export const dynamicParams = false;
export const dynamic = "force-dynamic";
export const generateStaticParams = () => locales.map((locale) => ({ locale }));

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const d = t(locale);
  return {
    title: { default: `${BRAND} — Private Helicopter Charter in Mongolia`, template: `%s | ${BRAND}` },
    description: d.desc,
    ...(publicSiteUrl() ? { metadataBase: publicSiteUrl()! } : { robots: { index: false, follow: false } }),
    openGraph: { type: "website", siteName: "A-JET Aviation", locale: ogLocale(locale), images: [OG_IMAGE] },
  };
}

export default async function RootLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [copy, slots] = await Promise.all([getSiteCopy(locale), getMediaSlots()]);
  const d = t(locale, copy);
  const credits: [string, string][] = Array.from(new Map(
    slots.filter((slot) => slot.creditText).map((slot) => [slot.creditText, slot.creditUrl]),
  ));

  const rawPhone = copy.contactPhone?.trim();
  const rawEmail = copy.contactEmail?.trim();
  const isReal = (value?: string) =>
    !!value && !value.includes("[") && value !== "+976 7000 0000" && !value.toLowerCase().endsWith("@example.com");
  const phone = isReal(rawPhone) ? rawPhone : undefined;
  const email = isReal(rawEmail) ? rawEmail : undefined;

  return (
    <html lang={locale} data-scroll-behavior="smooth" className={manrope.variable}>
      <body className="site">
        <div id="top" />
        <JsonLd data={organizationJsonLd(locale, { phone, email })} />
        <a className="skip-link" href="#main-content">{locale === "mn" ? "Үндсэн агуулга руу" : "Skip to content"}</a>
        <ScrollMotion />
        <SiteHeader
          locale={locale}
          brand={BRAND}
          brandTag={d.brandTag}
          phone={phone}
          labels={{
            fleet: d.nav.fleet,
            services: d.nav.services,
            safety: d.nav.safety,
            about: d.nav.about,
            helipads: d.nav.helipads,
            destinations: d.nav.destinations,
            quote: d.nav.quote,
          }}
        />
        <main id="main-content">{children}</main>
        <SiteFooter locale={locale} brand={BRAND} d={d} phone={phone} email={email} credits={credits} />
      </body>
    </html>
  );
}
