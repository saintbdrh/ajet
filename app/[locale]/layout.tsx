import { publicSiteUrl } from "@/lib/site-url";
import { contactPhones } from "@/lib/phone";
import JsonLd from "@/components/JsonLd";
import { OG_IMAGE, ogLocale, organizationJsonLd } from "@/lib/seo";
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { cookies, headers } from "next/headers";
import type { ReactNode } from "react";
import { benzin, figureSerif, textFace } from "@/lib/fonts";
import "../public.css";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import MediaSlotOverrides from "@/components/MediaSlotOverrides";
import PlusMenu from "@/components/PlusMenu";
import { features } from "@/lib/motion";
import ScrollMotion from "@/components/ScrollMotion";
import SiteEditor from "@/components/editor/SiteEditor";
import SiteBanner from "@/components/SiteBanner";
import UiTextScope from "@/components/UiTextScope";
import ElementStyleScope from "@/components/ElementStyleScope";
import { publicBanner } from "@/lib/site-banner";
import { authorizeAdmin } from "@/lib/admin";
import { hasRole } from "@/lib/admin-dev";
import { editorFields, editorRecordFields, editorUiFields, editorPageGroups, editorPages, type EditorSlot } from "@/lib/editor-fields";
import { EDIT_MODE_COOKIE } from "@/lib/editor-mode";
import { mediaUrl } from "@/lib/media";
import { BRAND, isLocale, locales, t } from "@/lib/i18n";
import { pickText } from "@/lib/cms-fields";
import { getDestinations, getElementStyles, getFleet, getMediaSlots, getSiteText, getUiCopy } from "@/lib/content";
import { getPublicBlogPosts } from "@/lib/blog";
import { getCharterServices } from "@/lib/charter-services-store";
import { getHomeCards } from "@/lib/home-cards-store";
import { getSavedHidden } from "@/lib/layout";
import { pageText } from "@/lib/text/page-text";
import { getDatabase } from "@/lib/db";
import { listPlaces } from "@/lib/routes";

const headerTextKeys = [
  "navEstimate", "navServices", "navQuote", "navSafety", "navAbout", "footerFaqLink",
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
  const [cms, slots, banner, posts, services, uiCopy, styles] = await Promise.all([
    getSiteText(locale), getMediaSlots(), publicBanner(locale), getPublicBlogPosts(locale), getCharterServices(), getUiCopy(locale), getElementStyles(),
  ]);
  // The website editor and the saved style rules work on the Mongolian and English pages only: they find an element by its stored
  // wording, which a Chinese page does not show (lib/zh.ts).
  const editLocale = locale === "zh" ? null : locale;
  const needsRecordFields = styles.some((rule) => rule.target.startsWith("text:db:"));
  const recordFieldsForStyles = await (async () => {
    if (!needsRecordFields || !editLocale) return [];
    const [fleet, destinations, db, cards] = await Promise.all([getFleet(), getDestinations(), getDatabase(), getHomeCards()]);
    const places = db ? (await listPlaces(db)).filter((place) => place.isPublished) : [];
    return editorRecordFields(editLocale, services, fleet, destinations, places, Object.values(cards).flat(), posts);
  })();
  // Visitors only need the fields that saved styles point at, plus any field showing the same words (they decide which key an
  // element binds to, so the occurrence numbers match the editor's). Sending every field made each page ~600 KB heavier.
  const styledKeys = new Set(styles.flatMap((rule) => /^text:(.+):\d+$/.exec(rule.target)?.slice(1) ?? []));
  const words = (value: string) => value.replace(/\s+/g, " ").trim();
  const styleFields = (() => {
    if (!styledKeys.size || !editLocale) return [];
    const all = [...editorFields(editLocale, cms), ...editorUiFields(editLocale, uiCopy), ...recordFieldsForStyles];
    const styledWords = new Set(all.filter((field) => styledKeys.has(field.key)).map((field) => words(field.value)));
    return all.filter((field) => styledWords.has(words(field.value)));
  })();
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
  let editorOwnsStyleBinding = false;
  if (editLocale && (await cookies()).get(EDIT_MODE_COOKIE)?.value === "1") {
    const authorization = await authorizeAdmin(await headers());
    if ("email" in authorization) {
      const canEdit = hasRole(authorization, "content_editor");
      editorOwnsStyleBinding = canEdit;
      const recordFields = canEdit
        ? await (async () => {
          if (recordFieldsForStyles.length) return recordFieldsForStyles;
          const [fleet, destinations, db, cards] = await Promise.all([getFleet(), getDestinations(), getDatabase(), getHomeCards()]);
          const places = db ? (await listPlaces(db)).filter((place) => place.isPublished) : [];
          return editorRecordFields(editLocale, services, fleet, destinations, places, Object.values(cards).flat(), posts);
        })()
        : [];
      const savedHidden = canEdit ? await getSavedHidden() : {};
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
          locale={editLocale}
          email={authorization.email}
          readOnly={!canEdit}
          fields={[...editorFields(editLocale, cms), ...editorUiFields(editLocale, uiCopy), ...recordFields]}
          slots={editorSlots}
          pages={editorPages(editLocale)}
          pageGroups={editorPageGroups}
          styles={styles}
          savedHidden={savedHidden}
        />
      );
    }
  }

  return (
    <html lang={locale === "zh" ? "zh-Hans" : locale} data-scroll-behavior="smooth" className={`${textFace.variable} ${benzin.variable} ${figureSerif.variable}`}>
      <body className="site">
        <UiTextScope locale={locale} copy={uiCopy}>
        <div id="top" />
        <JsonLd data={organizationJsonLd(locale, { phone: contactPhones(phone)[0]?.label, email })} />
        <a className="skip-link" href="#main-content">{pageText[locale].layout.skipToContent}</a>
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
        <SiteFooter locale={locale} brand={BRAND} d={d} cms={cms} phone={phone} email={email} credits={credits} />
        <MediaSlotOverrides slots={slots} locale={locale} />
        {!editorOwnsStyleBinding && styles.length > 0 && <ElementStyleScope locale={locale} fields={styleFields} pageGroups={editorPageGroups} rules={styles} />}
        {banner && <SiteBanner {...banner} closeLabel={pageText[locale].layout.close} />}
        {features.plusMenu && <PlusMenu locale={locale} phone={phone} facebook={cms.socialFacebook} />}
        {editor}
        </UiTextScope>
      </body>
    </html>
  );
}
