// Every string the admin Text screen can edit. Browser-safe (no database imports).
//
// Each field names its page group, its admin label (area + part, translated in
// lib/admin-dictionary.ts) and its built-in Mongolian and English default, read
// from the public dictionaries. Public pages and components read the live value
// as `cms.<key>` from getSiteText(locale) (lib/content.ts); the guard test
// tests/cms-fields-used.test.mjs fails if a key here is never read that way.
//
// Key rules: letters and digits only (history restore relies on it). Keys that
// were already shown on the site keep their old names so saved overrides carry
// over. Retired keys (heroTitle, servicesIntro, galleryTitle, stat1Value, …) must
// not be reused: stale rows for them may still exist in site_copy.
import { charterGroups, charterSectionText } from "@/lib/charter-services";
import { experienceCopy } from "@/lib/experiences";
import { blogCopy, fleetCopy, homeLakeCopy } from "@/lib/section-copy";
import { shopText } from "@/lib/shop-types";
import { workText } from "@/lib/work-text";
import { t, type Locale } from "@/lib/i18n";
import { journeyCopy } from "@/lib/journey";
import { lakeTour } from "@/lib/lake-tour";
import { smsTemplateDefaults } from "@/lib/notification-templates";

export const cmsGroups = [
  "home", "services", "servicePages", "fleet", "about", "safety", "faq",
  "helipads", "destinations", "lounges", "careers", "planner",
  "request", "blog", "shop", "callToAction", "navigation", "footer", "search", "staffAlerts",
] as const;
export type CmsGroup = (typeof cmsGroups)[number];

export type CmsPart =
  | "kicker" | "title" | "intro" | "text" | "button" | "link" | "name" | "detail"
  | "question" | "answer" | "note" | "caption" | "status" | "tagline" | "item"
  | "phone" | "phoneLabel" | "email" | "address" | "description" | "tabTitle" | "heading";

export type CmsArea =
  | "opening" | "services" | "routes" | "routeCard" | "stats" | "aircraft" | "closing"
  | "facts" | "why" | "reason" | "ways" | "sites" | "rental"
  | "step" | "intro" | "charter" | "catering" | "photography" | "transfers"
  | "missions" | "mission" | "requests" | "page" | "preparationCharter" | "preparationCatering"
  | "preparationPhotography" | "preparationTransfers" | "cabin" | "care" | "gallery" | "guide"
  | "guideItem" | "question" | "experiences" | "experience" | "lakeTour" | "image" | "links"
  | "contact" | "shared" | "smsRequest" | "smsApproved" | "smsDeclined" | "smsConfirmed" | "smsShopOrder" | "smsPartner" | "smsInvestor"
  | "facebook" | "instagram" | "youtube" | "linkedin"
  | "servicesSection" | "weather" | "blogSection" | "workSeekers" | "workPartners" | "workInvestors" | "shopSection" | "shopCheckout";

export type CmsField = {
  key: string;
  group: CmsGroup;
  area?: CmsArea;
  /** Item number within the area, e.g. route card 2. */
  n?: number;
  part: CmsPart;
  multiline?: boolean;
  input?: "email" | "tel";
  defaults: Record<Locale, string>;
};

type Get = (locale: Locale) => string;
type Options = { area?: CmsArea; n?: number; multiline?: boolean; input?: "email" | "tel" };

function field<const K extends string>(key: K, group: CmsGroup, part: CmsPart, get: Get, options: Options = {}) {
  return { key, group, part, ...options, defaults: { mn: get("mn"), en: get("en") } } satisfies CmsField;
}
const ml = (options: Omit<Options, "multiline"> = {}): Options => ({ ...options, multiline: true });
const d = t;
const j = (locale: Locale) => journeyCopy[locale];
const x = (locale: Locale) => experienceCopy[locale];
const serviceText = (id: "charter" | "catering" | "photography", part: "name" | "body" | "detail"): Get =>
  (l) => j(l).services.find((service) => service.id === id)![part];

export const cmsFields = [
  // Home page: the company statistics (lib/company-stats.ts reads these; its captions for facts 1, 2 and 4 are fixed there). Facts 1–4
  // default to the figures the client supplied. A figure shows only when filled in.
  field("fact1Value", "home", "title", () => "25+", { area: "facts", n: 1 }),
  field("fact2Value", "home", "title", () => "2", { area: "facts", n: 2 }),
  // Blank by default: "100% flight record" is an absolute claim with no record behind it on the site. An editor can still fill it in.
  field("fact3Value", "home", "title", () => "", { area: "facts", n: 3 }),
  field("fact3Label", "home", "caption", (l) => (l === "mn" ? "нислэгийн амжилт" : "flight record"), { area: "facts", n: 3 }),
  field("fact4Value", "home", "title", () => "10,000+", { area: "facts", n: 4 }),

  // Home page. The older home sections (personal journeys, facts band, why us, journeys, six ways, landing sites, the aircraft band)
  // were removed in December 2026 with their fields; their keys are retired (tests/cms-fields-used.test.mjs).
  field("homeTitle", "home", "title", (l) => d(l).home.title, { area: "opening" }),
  field("homeIntro", "home", "intro", (l) => d(l).home.intro, ml({ area: "opening" })),
  field("heroCta", "home", "button", (l) => d(l).hero.cta, { area: "opening" }),
  // The Khagiin Khar Lake card, first of Popular Flight Destinations (the lake band with its price and stops was removed in December 2026).
  field("homeLakeTitle", "home", "title", (l) => homeLakeCopy[l].title, { area: "lakeTour" }),
  field("homeLakeBody", "home", "text", (l) => homeLakeCopy[l].body, ml({ area: "lakeTour" })),

  // The home page's Services section and each service's page (/services/<id>). The services themselves are edited on the admin
  // Services screen; these are the words around them.
  field("charterSectionTitle", "services", "title", (l) => charterSectionText[l].title, { area: "servicesSection" }),
  field("charterGroupPrivate", "services", "name", (l) => charterGroups[0].title[l], { area: "servicesSection", n: 1 }),
  field("charterGroupBusiness", "services", "name", (l) => charterGroups[1].title[l], { area: "servicesSection", n: 2 }),
  field("charterGroupSpecialized", "services", "name", (l) => charterGroups[2].title[l], { area: "servicesSection", n: 3 }),
  field("servicePageBook", "servicePages", "button", (l) => charterSectionText[l].book, { area: "page" }),
  field("servicePageFacts", "servicePages", "heading", (l) => charterSectionText[l].facts, { area: "page" }),
  field("servicePagePhotos", "servicePages", "heading", (l) => charterSectionText[l].photos, { area: "gallery" }),
  field("servicePageMore", "servicePages", "heading", (l) => charterSectionText[l].more, { area: "services" }),

  // The request form (/quote): the names of its three request types and its note. (The older /services pages that also showed them
  // were retired in December 2026 with their fields.)
  field("serviceCharterName", "request", "name", serviceText("charter", "name"), { area: "charter" }),
  field("serviceCateringName", "request", "name", serviceText("catering", "name"), { area: "catering" }),
  field("servicePhotographyName", "request", "name", serviceText("photography", "name"), { area: "photography" }),
  field("requestsTitle", "request", "kicker", (l) => j(l).requestsTitle, { area: "requests" }),
  field("requestsBody", "request", "note", (l) => j(l).requestsBody, ml({ area: "requests" })),

  // The blog page (/blog). Posts are written on the admin Blog screen.
  field("blogPageTitle", "blog", "title", (l) => blogCopy[l].title, { area: "intro" }),
  field("blogPageIntro", "blog", "intro", (l) => blogCopy[l].intro, ml({ area: "intro" })),

  // The Merch shop (/shop, the Lounge page and the cart). Products are edited on the admin Shop screen; the cart's own labels are not edited here.
  field("shopKicker", "shop", "kicker", (l) => shopText[l].kicker, { area: "intro" }),
  field("shopTitle", "shop", "title", (l) => shopText[l].title, { area: "intro" }),
  field("shopIntro", "shop", "intro", (l) => shopText[l].intro, ml({ area: "intro" })),
  field("shopBuyButton", "shop", "button", (l) => shopText[l].buy, { area: "shopSection" }),
  field("shopCheckoutIntro", "shop", "intro", (l) => shopText[l].checkoutIntro, ml({ area: "shopCheckout" })),
  field("shopSuccessTitle", "shop", "title", (l) => shopText[l].successTitle, { area: "shopCheckout" }),
  field("shopSuccessBody", "shop", "text", (l) => shopText[l].successBody, ml({ area: "shopCheckout" })),

  // Fleet page
  field("fleetKicker", "fleet", "kicker", (l) => d(l).fleet.kicker, { area: "intro" }),
  field("fleetTitle", "fleet", "title", (l) => d(l).fleet.title, { area: "intro" }),
  field("fleetIntro", "fleet", "intro", (l) => d(l).fleet.intro, ml({ area: "intro" })),
  field("fleetBookButton", "fleet", "button", (l) => d(l).fleet.book, { area: "aircraft" }),
  // The facts on the home page's EC145 slideshow. Range, cruise speed and payload show only once verified on the Aircraft screen.
  field("fleetEnginesLabel", "fleet", "caption", (l) => fleetCopy[l].engines, { area: "aircraft", n: 1 }),
  field("fleetSeatsLabel", "fleet", "caption", (l) => fleetCopy[l].seats, { area: "aircraft", n: 2 }),
  field("fleetCountValue", "fleet", "title", () => "2", { area: "aircraft", n: 3 }),
  field("fleetCountLabel", "fleet", "caption", (l) => fleetCopy[l].fleet, { area: "aircraft", n: 3 }),
  field("fleetRangeLabel", "fleet", "caption", (l) => fleetCopy[l].range, { area: "aircraft", n: 4 }),
  field("fleetCruiseLabel", "fleet", "caption", (l) => fleetCopy[l].cruise, { area: "aircraft", n: 5 }),
  field("fleetPayloadLabel", "fleet", "caption", (l) => fleetCopy[l].payload, { area: "aircraft", n: 6 }),
  field("fleetNoPhoto", "fleet", "caption", (l) => d(l).fleet.noPhoto, { area: "aircraft" }),
  field("fleetEmpty", "fleet", "note", (l) => d(l).fleet.empty, { area: "aircraft" }),
  field("fleetGalleryKicker", "fleet", "kicker", (l) => d(l).aircraftGallery.eyebrow, { area: "gallery" }),
  field("fleetGalleryTitle", "fleet", "title", (l) => d(l).aircraftGallery.title, { area: "gallery" }),
  field("fleetGalleryHint", "fleet", "note", (l) => d(l).aircraftGallery.hint, { area: "gallery" }),
  field("guideKicker", "fleet", "kicker", (l) => d(l).passengerGuide.eyebrow, { area: "guide" }),
  field("guideTitle", "fleet", "title", (l) => d(l).passengerGuide.title, ml({ area: "guide" })),
  field("guideLink", "fleet", "link", (l) => d(l).passengerGuide.link, { area: "guide" }),
  field("guide1Question", "fleet", "question", (l) => d(l).passengerGuide.items[0][0], { area: "guideItem", n: 1 }),
  field("guide1Answer", "fleet", "answer", (l) => d(l).passengerGuide.items[0][1], ml({ area: "guideItem", n: 1 })),
  field("guide2Question", "fleet", "question", (l) => d(l).passengerGuide.items[1][0], { area: "guideItem", n: 2 }),
  field("guide2Answer", "fleet", "answer", (l) => d(l).passengerGuide.items[1][1], ml({ area: "guideItem", n: 2 })),
  field("guide3Question", "fleet", "question", (l) => d(l).passengerGuide.items[2][0], { area: "guideItem", n: 3 }),
  field("guide3Answer", "fleet", "answer", (l) => d(l).passengerGuide.items[2][1], ml({ area: "guideItem", n: 3 })),

  // About page
  field("aboutTitle", "about", "title", (l) => d(l).about.title),
  field("aboutIntro", "about", "intro", (l) => d(l).about.intro, ml()),
  field("aboutBody", "about", "text", (l) => d(l).about.body, ml()),
  // Social channels (About Us → Social Media): full addresses; an empty one is not shown.
  field("socialFacebook", "about", "link", () => "", { area: "facebook" }),
  field("socialInstagram", "about", "link", () => "", { area: "instagram" }),
  field("socialYoutube", "about", "link", () => "", { area: "youtube" }),
  field("socialLinkedin", "about", "link", () => "", { area: "linkedin" }),

  // Safety page (the checklist and certificates are not editable here)
  field("safetyKicker", "safety", "kicker", (l) => d(l).safety.kicker),
  field("safetyTitle", "safety", "title", (l) => d(l).safety.title),
  field("safetyIntro", "safety", "intro", (l) => d(l).safety.intro, ml()),
  field("safetySubhead", "safety", "heading", (l) => d(l).safetySubhead),

  // FAQ page
  field("faqKicker", "faq", "kicker", (l) => d(l).faq.kicker),
  field("faqTitle", "faq", "title", (l) => d(l).faq.title),
  field("faq1Question", "faq", "question", (l) => d(l).faq.items[0][0], { area: "question", n: 1 }),
  field("faq1Answer", "faq", "answer", (l) => d(l).faq.items[0][1], ml({ area: "question", n: 1 })),
  field("faq2Question", "faq", "question", (l) => d(l).faq.items[1][0], { area: "question", n: 2 }),
  field("faq2Answer", "faq", "answer", (l) => d(l).faq.items[1][1], ml({ area: "question", n: 2 })),
  field("faq3Question", "faq", "question", (l) => d(l).faq.items[2][0], { area: "question", n: 3 }),
  field("faq3Answer", "faq", "answer", (l) => d(l).faq.items[2][1], ml({ area: "question", n: 3 })),
  field("faq4Question", "faq", "question", (l) => d(l).faq.items[3][0], { area: "question", n: 4 }),
  field("faq4Answer", "faq", "answer", (l) => d(l).faq.items[3][1], ml({ area: "question", n: 4 })),

  // Helipads page (individual landing sites are not editable here)
  field("padsKicker", "helipads", "kicker", (l) => d(l).pads.kicker),
  field("padsTitle", "helipads", "title", (l) => d(l).pads.title),
  field("padsIntro", "helipads", "intro", (l) => d(l).pads.intro, ml()),
  field("padsNote", "helipads", "note", (l) => d(l).pads.note, ml()),

  // Tour itineraries page (/destinations); the destination block also closes the helipads page
  field("destKicker", "destinations", "kicker", (l) => d(l).dest.kicker, { area: "intro" }),
  field("destIntro", "destinations", "intro", (l) => d(l).dest.intro, ml({ area: "intro" })),
  field("destTitle", "destinations", "heading", (l) => d(l).dest.title, { area: "intro" }),
  field("lakeTitle", "destinations", "title", (l) => lakeTour[l].title, { area: "lakeTour" }),
  field("lakeLegend", "destinations", "heading", (l) => d(l).lake.legend, { area: "lakeTour" }),
  field("lakeNotice", "destinations", "note", (l) => lakeTour[l].notice, ml({ area: "lakeTour" })),
  field("lakeCta", "destinations", "button", (l) => d(l).lake.cta, { area: "lakeTour" }),

  // (The older Airport Express page, /airport-express, now redirects to /services/airport-express; its fields were retired in December 2026.)

  // Lounge section of the home page
  field("loungeTitle", "lounges", "title", (l) => x(l).loungeTitle),
  field("loungeBadge", "lounges", "caption", (l) => (l === "mn" ? "Тун удахгүй" : "Coming soon"), { area: "opening" }),
  field("loungeStatus", "lounges", "status", (l) => x(l).loungeStatus),
  field("loungeImage1", "lounges", "caption", (l) => x(l).loungeImages[0], { area: "image", n: 1 }),

  // Job openings on the Work With Us page (the interest form itself is not editable here)
  // Work With Us (home #work and /work): the three pathways. The forms' own labels are not edited here.
  field("workTitle", "careers", "title", (l) => workText[l].title, { area: "intro" }),
  field("workIntro", "careers", "intro", (l) => workText[l].intro, ml({ area: "intro" })),
  field("workSeekersTitle", "careers", "title", (l) => workText[l].seekers, { area: "workSeekers" }),
  field("workSeekersIntro", "careers", "intro", (l) => workText[l].seekersIntro, ml({ area: "workSeekers" })),
  field("workSeekersOpen", "careers", "button", (l) => workText[l].openSeekers, { area: "workSeekers" }),
  field("workPartnersTitle", "careers", "title", (l) => workText[l].partners, { area: "workPartners" }),
  field("workPartnersIntro", "careers", "intro", (l) => workText[l].partnersIntro, ml({ area: "workPartners" })),
  field("workPartnersOpen", "careers", "button", (l) => workText[l].openPartners, { area: "workPartners" }),
  field("workInvestorsTitle", "careers", "title", (l) => workText[l].investors, { area: "workInvestors" }),
  field("workInvestorsIntro", "careers", "intro", (l) => workText[l].investorsIntro, ml({ area: "workInvestors" })),
  field("workInvestorsOpen", "careers", "button", (l) => workText[l].openInvestors, { area: "workInvestors" }),
  field("workInvestorsNote", "careers", "note", (l) => workText[l].investorNote, ml({ area: "workInvestors" })),
  field("careerOpenPositions", "careers", "heading", (l) => x(l).openPositions),
  field("careerNoPositions", "careers", "text", (l) => x(l).noPositions, ml()),

  // Journey planner (/estimate); the planner controls are not editable here
  field("plannerTitle", "planner", "title", (l) => d(l).planner.title, ml()),

  // Request page (/quote)
  field("quoteTitle", "request", "title", (l) => d(l).form.title),
  field("heroPhone", "request", "phoneLabel", (l) => d(l).hero.phone),
  field("quoteReplyTime", "request", "note", (l) => d(l).form.replyTime, ml()),

  // Shared call to action at the end of the fleet, about, safety, helipads and tour pages
  field("ctaKicker", "callToAction", "kicker", (l) => d(l).cta.kicker),
  field("ctaTitle", "callToAction", "title", (l) => d(l).cta.title),
  field("ctaSub", "callToAction", "text", (l) => d(l).cta.sub, ml()),
  field("ctaButton", "callToAction", "button", (l) => d(l).cta.btn),
  field("moreLink", "callToAction", "link", (l) => d(l).more, { area: "shared" }),

  // Header and footer menus
  field("navEstimate", "navigation", "link", (l) => d(l).nav.estimate, { n: 1 }),
  field("navFleet", "navigation", "link", (l) => d(l).nav.fleet, { n: 2 }),
  field("navServices", "navigation", "link", (l) => d(l).nav.services, { n: 3 }),
  field("navLounges", "navigation", "link", (l) => x(l).lounges, { n: 6 }),
  field("navCareers", "navigation", "link", (l) => x(l).careers, { n: 7 }),
  field("navSafety", "navigation", "link", (l) => d(l).nav.safety, { n: 8 }),
  field("navAbout", "navigation", "link", (l) => d(l).nav.about, { n: 9 }),
  field("navHelipads", "navigation", "link", (l) => d(l).nav.helipads, { n: 10 }),
  field("navQuote", "navigation", "button", (l) => d(l).nav.quote),

  // Footer and contact details
  field("footerExplore", "footer", "heading", (l) => d(l).foot.explore, { area: "links", n: 1 }),
  field("footerCompany", "footer", "heading", (l) => d(l).foot.company, { area: "links", n: 2 }),
  field("footerFaqLink", "footer", "link", (l) => d(l).foot.faqLink, { area: "links", n: 1 }),
  field("footerPrivacyLink", "footer", "link", (l) => d(l).foot.privacyLink, { area: "links", n: 2 }),
  field("footerContactHeading", "footer", "heading", (l) => d(l).foot.contact, { area: "contact" }),
  field("footerAddress", "footer", "address", (l) => d(l).foot.address, { area: "contact" }),
  field("contactPhone", "footer", "phone", () => "+976 7272 5598, +976 7272 5499", { area: "contact", input: "tel" }),
  field("contactEmail", "footer", "email", () => "", { area: "contact", input: "email" }),

  // Search engines and link previews
  field("siteTitle", "search", "title", (l) => d(l).siteTitle),
  field("siteDescription", "search", "description", (l) => d(l).desc, ml()),

  // Staff alerts by SMS. Not shown on the public site: lib/notifications.ts reads them from site_copy.
  // Keep them short: Mongolian is sent as UCS-2, so one SMS is 70 characters and a longer text costs more.
  field("smsRequestReceived", "staffAlerts", "text", (l) => smsTemplateDefaults.smsRequestReceived[l], { area: "smsRequest" }),
  field("smsClientApproved", "staffAlerts", "text", (l) => smsTemplateDefaults.smsClientApproved[l], { area: "smsApproved" }),
  field("smsClientDeclined", "staffAlerts", "text", (l) => smsTemplateDefaults.smsClientDeclined[l], { area: "smsDeclined" }),
  field("smsFlightConfirmed", "staffAlerts", "text", (l) => smsTemplateDefaults.smsFlightConfirmed[l], { area: "smsConfirmed" }),
  field("smsShopOrder", "staffAlerts", "text", (l) => smsTemplateDefaults.smsShopOrder[l], { area: "smsShopOrder" }),
  field("smsPartnerInquiry", "staffAlerts", "text", (l) => smsTemplateDefaults.smsPartnerInquiry[l], { area: "smsPartner" }),
  field("smsInvestorInquiry", "staffAlerts", "text", (l) => smsTemplateDefaults.smsInvestorInquiry[l], { area: "smsInvestor" }),
] as const;

export type CmsCopyKey = (typeof cmsFields)[number]["key"];
export type CmsCopy = Partial<Record<CmsCopyKey, string>>;
/** Every editable string for one locale: the saved override, otherwise the built-in default. */
export type SiteText = Record<CmsCopyKey, string>;

export const CMS_COPY_KEYS: readonly CmsCopyKey[] = cmsFields.map((item) => item.key);
const keySet: ReadonlySet<string> = new Set(CMS_COPY_KEYS);
export const isCmsCopyKey = (key: string): key is CmsCopyKey => keySet.has(key);

export function defaultCopyValue(locale: Locale, key: CmsCopyKey): string {
  return cmsFields.find((item) => item.key === key)!.defaults[locale];
}

/** A blank override counts as "not set", so clearing a field can never blank a heading. */
export function siteText(locale: Locale, overrides: CmsCopy = {}): SiteText {
  const text = {} as SiteText;
  for (const item of cmsFields) {
    const value = overrides[item.key];
    text[item.key] = value !== undefined && value.trim() !== "" ? value : item.defaults[locale];
  }
  return text;
}

/** Narrows the site text to the keys a client component needs, keeping its props small. */
export function pickText<const K extends CmsCopyKey>(text: SiteText, keys: readonly K[]): Pick<SiteText, K> {
  return Object.fromEntries(keys.map((key) => [key, text[key]])) as Pick<SiteText, K>;
}
