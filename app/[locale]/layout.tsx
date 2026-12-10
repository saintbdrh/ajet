import { publicSiteUrl } from "@/lib/site-url";
import { contactPhones } from "@/lib/phone";
import JsonLd from "@/components/JsonLd";
import { OG_IMAGE, ogLocale, organizationJsonLd } from "@/lib/seo";
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { cookies, headers } from "next/headers";
import type { ReactNode } from "react";
import { displayStandIn, figureSerif, manrope } from "@/lib/fonts";
import "../public.css";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import PlusMenu from "@/components/PlusMenu";
import { features } from "@/lib/motion";
import ScrollMotion from "@/components/ScrollMotion";
import SiteEditor from "@/components/editor/SiteEditor";
import SiteBanner from "@/components/SiteBanner";
import { publicBanner } from "@/lib/site-banner";
import { authorizeAdmin } from "@/lib/admin";
import { hasRole } from "@/lib/admin-dev";
import { editorFields, editorPageGroups, editorPages, type EditorSlot } from "@/lib/editor-fields";
import { EDIT_MODE_COOKIE } from "@/lib/editor-mode";
import { mediaUrl } from "@/lib/media";
import { BRAND, isLocale, locales, t } from "@/lib/i18n";
import { pickText } from "@/lib/cms-fields";
import { getMediaSlots, getSiteText } from "@/lib/content";
import { getPublicBlogPosts } from "@/lib/blog";
import { getCharterServices } from "@/lib/charter-services-store";

const headerTextKeys = [
  "navEstimate", "navFleet", "navLounges", "navServices", "navQuote", "navSafety", "navAbout", "footerFaqLink",
] as const;

// The phone browser's bar takes the page's black (identity.css `.site { background: #000 }`).
export const viewport: Viewport = { themeColor: "#000000" };

export const dynamicParams = false;
export const dynamic = "force-dynamic";
export const generateStaticParams = () => locales.map((locale) => ({ locale }));

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const cms = await getSiteText(locale);
  return {
    title: { default: `${BRAND} — ${cms.siteTitle}`, template: `%s | ${BRAND}` },
    description: cms.siteDescription,
    ...(publicSiteUrl() ? { metadataBase: publicSiteUrl()! } : { robots: { index: false, follow: false } }),
    openGraph: { type: "website", siteName: "A-JET Aviation", locale: ogLocale(locale), images: [OG_IMAGE] },
  };
}

export default async function RootLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [cms, slots, banner, posts, services] = await Promise.all([getSiteText(locale), getMediaSlots(), publicBanner(locale), getPublicBlogPosts(locale), getCharterServices()]);
  // The Blog link (menu and footer) shows only once a post is published; until then the home page has no Blog section either.
  const hasBlog = posts.length > 0;
  const d = t(locale);
  // Credits an admin entered for a photo slot. The one Wikimedia photo in use is credited where it is shown (LakeTour, /estimate).
  const credits: [string, string][] = Array.from(new Map(
    slots.filter((slot) => slot.creditText).map((slot) => [slot.creditText, slot.creditUrl] as [string, string]),
  ));

  const rawPhone = cms.contactPhone.trim();
  const rawEmail = cms.contactEmail.trim();
  const isReal = (value?: string) =>
    !!value && !value.includes("[") && value !== "+976 7000 0000" && !value.toLowerCase().endsWith("@example.com");
  const phone = isReal(rawPhone) ? rawPhone : undefined;
  const email = isReal(rawEmail) ? rawEmail : undefined;

  // The editor renders only for a verified admin who turned edit mode on from the dashboard.
  // Reading the cookie is cheap; the Access check runs only when the cookie is present.
  let editor: ReactNode = null;
  if ((await cookies()).get(EDIT_MODE_COOKIE)?.value === "1") {
    const authorization = await authorizeAdmin(await headers());
    if ("email" in authorization) {
      const canEdit = hasRole(authorization, "content_editor");
      const editorSlots: EditorSlot[] = slots.map((slot) => ({
        key: slot.key,
        imageKey: slot.imageKey,
        path: mediaUrl(slot.imageKey),
        posterKey: slot.posterKey,
        posterPath: slot.posterKey ? mediaUrl(slot.posterKey) : null,
        focalX: slot.focalX,
        focalY: slot.focalY,
        altMn: slot.alt.mn,
        altEn: slot.alt.en,
        creditText: slot.creditText,
        creditUrl: slot.creditUrl,
      }));
      editor = (
        <SiteEditor
          locale={locale}
          email={authorization.email}
          readOnly={!canEdit}
          fields={editorFields(locale, cms)}
          slots={editorSlots}
          pages={editorPages(locale)}
          pageGroups={editorPageGroups}
        />
      );
    }
  }

  return (
    <html lang={locale} data-scroll-behavior="smooth" className={`${manrope.variable} ${displayStandIn.variable} ${figureSerif.variable}`}>
      <body className="site">
        <div id="top" />
        <JsonLd data={organizationJsonLd(locale, { phone: contactPhones(phone)[0]?.label, email })} />
        <a className="skip-link" href="#main-content">{locale === "mn" ? "Үндсэн агуулга руу" : "Skip to content"}</a>
        <ScrollMotion />
        <SiteHeader
          locale={locale}
          brand={BRAND}
          brandTag={d.brandTag}
          phone={phone}
          cms={pickText(cms, headerTextKeys)}
          hasBlog={hasBlog}
        />
        <main id="main-content">{children}</main>
        <SiteFooter locale={locale} brand={BRAND} d={d} cms={cms} phone={phone} email={email} credits={credits} hasBlog={hasBlog}
          services={services.map((service) => [service.id, service.title[locale]] as [string, string])} />
        {banner && <SiteBanner {...banner} closeLabel={locale === "mn" ? "Хаах" : "Close"} />}
        {features.plusMenu && <PlusMenu locale={locale} phone={phone} facebook={cms.socialFacebook} />}
        {editor}
      </body>
    </html>
  );
}
