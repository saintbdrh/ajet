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
import { experienceCopy } from "@/lib/experiences";
import { t, type Locale } from "@/lib/i18n";
import { journeyCopy } from "@/lib/journey";
import { lakeTour } from "@/lib/lake-tour";

export const cmsGroups = [
  "home", "process", "services", "servicePages", "fleet", "about", "safety", "faq",
  "helipads", "destinations", "airportExpress", "lounges", "careers", "planner",
  "request", "callToAction", "navigation", "footer", "search",
] as const;
export type CmsGroup = (typeof cmsGroups)[number];

export type CmsPart =
  | "kicker" | "title" | "intro" | "text" | "button" | "link" | "name" | "detail"
  | "question" | "answer" | "note" | "caption" | "status" | "tagline" | "item"
  | "phone" | "phoneLabel" | "email" | "address" | "description" | "tabTitle" | "heading";

export type CmsArea =
  | "opening" | "services" | "routes" | "routeCard" | "stats" | "aircraft" | "closing"
  | "step" | "intro" | "charter" | "catering" | "photography" | "transfers"
  | "missions" | "mission" | "requests" | "page" | "preparationCharter" | "preparationCatering"
  | "preparationPhotography" | "preparationTransfers" | "cabin" | "care" | "gallery" | "guide"
  | "guideItem" | "question" | "experiences" | "experience" | "lakeTour" | "image" | "links"
  | "contact" | "shared";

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
const prep = (id: "charter" | "catering" | "photography" | "transfers", index: number): Get =>
  (l) => d(l).serviceDetail.preparation[id][index];

export const cmsFields = [
  // Home page
  field("homeKicker", "home", "kicker", (l) => d(l).home.eyebrow, { area: "opening" }),
  field("homeTitle", "home", "title", (l) => d(l).home.title, { area: "opening" }),
  field("homeIntro", "home", "intro", (l) => d(l).home.intro, ml({ area: "opening" })),
  field("homePrimaryCta", "home", "button", (l) => d(l).home.primaryCta, { area: "opening" }),
  field("homeSecondaryCta", "home", "link", (l) => d(l).home.secondaryCta, { area: "opening" }),
  field("homeTagline", "home", "tagline", (l) => d(l).home.tagline, { area: "opening" }),
  field("homeServicesKicker", "home", "kicker", (l) => d(l).home.servicesEyebrow, { area: "services" }),
  field("homeServicesTitle", "home", "title", (l) => d(l).home.servicesTitle, { area: "services" }),
  field("homeServiceLink", "home", "link", (l) => d(l).home.serviceLink, { area: "services" }),
  field("homeRoutesKicker", "home", "kicker", (l) => d(l).home.routesEyebrow, { area: "routes" }),
  field("homeRoutesTitle", "home", "title", (l) => d(l).home.routesTitle, { area: "routes" }),
  field("homeRoute1Title", "home", "title", (l) => d(l).home.routes[0].title, { area: "routeCard", n: 1 }),
  field("homeRoute1Body", "home", "text", (l) => d(l).home.routes[0].body, ml({ area: "routeCard", n: 1 })),
  field("homeRoute1Link", "home", "link", (l) => d(l).home.routes[0].link, { area: "routeCard", n: 1 }),
  field("homeRoute2Title", "home", "title", (l) => d(l).home.routes[1].title, { area: "routeCard", n: 2 }),
  field("homeRoute2Body", "home", "text", (l) => d(l).home.routes[1].body, ml({ area: "routeCard", n: 2 })),
  field("homeRoute2Link", "home", "link", (l) => d(l).home.routes[1].link, { area: "routeCard", n: 2 }),
  field("homeRoute3Title", "home", "title", (l) => d(l).home.routes[2].title, { area: "routeCard", n: 3 }),
  field("homeRoute3Body", "home", "text", (l) => d(l).home.routes[2].body, ml({ area: "routeCard", n: 3 })),
  field("homeRoute3Link", "home", "link", (l) => d(l).home.routes[2].link, { area: "routeCard", n: 3 }),
  field("homeStatsKicker", "home", "kicker", (l) => d(l).home.statsEyebrow, { area: "stats" }),
  field("homeAircraftKicker", "home", "kicker", (l) => d(l).home.aircraftEyebrow, { area: "aircraft" }),
  field("homeAircraftLink", "home", "link", (l) => d(l).home.aircraftLink, { area: "aircraft" }),
  field("homeEditorialKicker", "home", "kicker", (l) => d(l).home.editorialEyebrow, { area: "closing" }),
  field("homeEditorialTitle", "home", "title", (l) => d(l).home.editorialTitle, { area: "closing" }),
  field("homeEditorialBody", "home", "text", (l) => d(l).home.editorialBody, ml({ area: "closing" })),
  field("heroCta", "home", "button", (l) => d(l).hero.cta, { area: "closing" }),

  // "Three steps" block on the home page and every service page
  field("processKicker", "process", "kicker", (l) => d(l).process.eyebrow),
  field("processTitle", "process", "title", (l) => d(l).process.title, ml()),
  field("processLink", "process", "link", (l) => d(l).process.link),
  field("processStep1Title", "process", "title", (l) => d(l).process.steps[0][0], { area: "step", n: 1 }),
  field("processStep1Body", "process", "text", (l) => d(l).process.steps[0][1], ml({ area: "step", n: 1 })),
  field("processStep2Title", "process", "title", (l) => d(l).process.steps[1][0], { area: "step", n: 2 }),
  field("processStep2Body", "process", "text", (l) => d(l).process.steps[1][1], ml({ area: "step", n: 2 })),
  field("processStep3Title", "process", "title", (l) => d(l).process.steps[2][0], { area: "step", n: 3 }),
  field("processStep3Body", "process", "text", (l) => d(l).process.steps[2][1], ml({ area: "step", n: 3 })),

  // Services overview (/services); service names and summaries also appear on the home page
  field("servicesPageKicker", "services", "kicker", (l) => j(l).kicker, { area: "intro" }),
  field("servicesPageTitle", "services", "title", (l) => j(l).title, { area: "intro" }),
  field("servicesPageIntro", "services", "intro", (l) => j(l).intro, ml({ area: "intro" })),
  field("serviceCharterName", "services", "name", serviceText("charter", "name"), { area: "charter" }),
  field("serviceCharterBody", "services", "text", serviceText("charter", "body"), ml({ area: "charter" })),
  field("serviceCharterDetail", "services", "detail", serviceText("charter", "detail"), ml({ area: "charter" })),
  field("serviceCateringName", "services", "name", serviceText("catering", "name"), { area: "catering" }),
  field("serviceCateringBody", "services", "text", serviceText("catering", "body"), ml({ area: "catering" })),
  field("serviceCateringDetail", "services", "detail", serviceText("catering", "detail"), ml({ area: "catering" })),
  field("servicePhotographyName", "services", "name", serviceText("photography", "name"), { area: "photography" }),
  field("servicePhotographyBody", "services", "text", serviceText("photography", "body"), ml({ area: "photography" })),
  field("servicePhotographyDetail", "services", "detail", serviceText("photography", "detail"), ml({ area: "photography" })),
  field("servicesServiceLink", "services", "link", (l) => d(l).servicesPage.serviceLink, { area: "services" }),
  field("transfersKicker", "services", "kicker", (l) => j(l).transferKicker, { area: "transfers" }),
  field("transfersTitle", "services", "title", (l) => j(l).transferTitle, { area: "transfers" }),
  field("transfersStatus", "services", "status", (l) => j(l).transferStatus, { area: "transfers" }),
  field("transfersBody", "services", "text", (l) => j(l).transferBody, ml({ area: "transfers" })),
  field("transfersAction", "services", "link", (l) => j(l).transferAction, { area: "transfers", n: 1 }),
  field("servicesTransfersLink", "services", "link", (l) => d(l).servicesPage.transfersLink, { area: "transfers", n: 2 }),
  field("missionsTitle", "services", "title", (l) => j(l).missionsTitle, { area: "missions" }),
  field("mission1Title", "services", "title", (l) => j(l).missions[0].title, { area: "mission", n: 1 }),
  field("mission1Body", "services", "text", (l) => j(l).missions[0].body, ml({ area: "mission", n: 1 })),
  field("mission2Title", "services", "title", (l) => j(l).missions[1].title, { area: "mission", n: 2 }),
  field("mission2Body", "services", "text", (l) => j(l).missions[1].body, ml({ area: "mission", n: 2 })),
  field("mission3Title", "services", "title", (l) => j(l).missions[2].title, { area: "mission", n: 3 }),
  field("mission3Body", "services", "text", (l) => j(l).missions[2].body, ml({ area: "mission", n: 3 })),
  field("requestsTitle", "services", "kicker", (l) => j(l).requestsTitle, { area: "requests" }),
  field("pricingTitle", "services", "title", (l) => j(l).pricingTitle, { area: "requests" }),
  field("pricingBody", "services", "text", (l) => j(l).pricingBody, ml({ area: "requests" })),
  field("servicesCtaButton", "services", "button", (l) => d(l).servicesPage.ctaButton, { area: "requests" }),
  field("requestsBody", "services", "note", (l) => j(l).requestsBody, ml({ area: "requests" })),

  // Individual service pages (/services/charter, /catering, /photography, /transfers)
  field("serviceBackLink", "servicePages", "link", (l) => d(l).serviceDetail.back, { area: "page" }),
  field("serviceRequestButton", "servicePages", "button", (l) => j(l).request, { area: "page" }),
  field("serviceDetailKicker", "servicePages", "kicker", (l) => d(l).serviceDetail.eyebrow, { area: "page" }),
  field("serviceDetailTitle", "servicePages", "title", (l) => d(l).serviceDetail.title, ml({ area: "page" })),
  field("servicePlanTitle", "servicePages", "heading", (l) => d(l).serviceDetail.planTitle, { area: "page" }),
  field("servicePrepCharter1", "servicePages", "item", prep("charter", 0), { area: "preparationCharter", n: 1 }),
  field("servicePrepCharter2", "servicePages", "item", prep("charter", 1), { area: "preparationCharter", n: 2 }),
  field("servicePrepCharter3", "servicePages", "item", prep("charter", 2), { area: "preparationCharter", n: 3 }),
  field("servicePrepCatering1", "servicePages", "item", prep("catering", 0), { area: "preparationCatering", n: 1 }),
  field("servicePrepCatering2", "servicePages", "item", prep("catering", 1), { area: "preparationCatering", n: 2 }),
  field("servicePrepCatering3", "servicePages", "item", prep("catering", 2), { area: "preparationCatering", n: 3 }),
  field("servicePrepPhotography1", "servicePages", "item", prep("photography", 0), { area: "preparationPhotography", n: 1 }),
  field("servicePrepPhotography2", "servicePages", "item", prep("photography", 1), { area: "preparationPhotography", n: 2 }),
  field("servicePrepPhotography3", "servicePages", "item", prep("photography", 2), { area: "preparationPhotography", n: 3 }),
  field("servicePrepTransfers1", "servicePages", "item", prep("transfers", 0), { area: "preparationTransfers", n: 1 }),
  field("servicePrepTransfers2", "servicePages", "item", prep("transfers", 1), { area: "preparationTransfers", n: 2 }),
  field("servicePrepTransfers3", "servicePages", "item", prep("transfers", 2), { area: "preparationTransfers", n: 3 }),
  field("servicePhotographyNote", "servicePages", "note", (l) => d(l).serviceDetail.photographyNote, ml({ area: "photography" })),
  field("transfersName", "servicePages", "title", (l) => j(l).transfers, { area: "transfers" }),
  field("transfersMetaTitle", "servicePages", "tabTitle", (l) => d(l).serviceDetail.transfersMetaTitle, { area: "transfers" }),

  // Fleet page
  field("fleetKicker", "fleet", "kicker", (l) => d(l).fleet.kicker, { area: "intro" }),
  field("fleetTitle", "fleet", "title", (l) => d(l).fleet.title, { area: "intro" }),
  field("fleetIntro", "fleet", "intro", (l) => d(l).fleet.intro, ml({ area: "intro" })),
  field("fleetBookButton", "fleet", "button", (l) => d(l).fleet.book, { area: "aircraft" }),
  field("fleetNoPhoto", "fleet", "caption", (l) => d(l).fleet.noPhoto, { area: "aircraft" }),
  field("fleetEmpty", "fleet", "note", (l) => d(l).fleet.empty, { area: "aircraft" }),
  field("cabinKicker", "fleet", "kicker", (l) => j(l).cabinKicker, { area: "cabin" }),
  field("cabinTitle", "fleet", "title", (l) => j(l).cabinTitle, { area: "cabin" }),
  field("cabinIntro", "fleet", "intro", (l) => j(l).cabinIntro, ml({ area: "cabin" })),
  field("cabinNote", "fleet", "note", (l) => j(l).cabinNote, ml({ area: "cabin" })),
  field("cabinViewButton", "fleet", "button", (l) => j(l).cabinView, { area: "cabin", n: 1 }),
  field("cabinExteriorButton", "fleet", "button", (l) => j(l).exteriorView, { area: "cabin", n: 2 }),
  field("cabinStudioLink", "fleet", "link", (l) => j(l).studioView, { area: "cabin" }),
  field("cabinCare1Title", "fleet", "title", (l) => j(l).care[0].title, { area: "care", n: 1 }),
  field("cabinCare1Body", "fleet", "text", (l) => j(l).care[0].body, ml({ area: "care", n: 1 })),
  field("cabinCare2Title", "fleet", "title", (l) => j(l).care[1].title, { area: "care", n: 2 }),
  field("cabinCare2Body", "fleet", "text", (l) => j(l).care[1].body, ml({ area: "care", n: 2 })),
  field("cabinCare3Title", "fleet", "title", (l) => j(l).care[2].title, { area: "care", n: 3 }),
  field("cabinCare3Body", "fleet", "text", (l) => j(l).care[2].body, ml({ area: "care", n: 3 })),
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
  field("aboutKicker", "about", "kicker", (l) => d(l).about.kicker),
  field("aboutTitle", "about", "title", (l) => d(l).about.title),
  field("aboutIntro", "about", "intro", (l) => d(l).about.intro, ml()),
  field("aboutBody", "about", "text", (l) => d(l).about.body, ml()),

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
  field("toursTitle", "destinations", "title", (l) => d(l).toursTitle, { area: "intro" }),
  field("destIntro", "destinations", "intro", (l) => d(l).dest.intro, ml({ area: "intro" })),
  field("destTitle", "destinations", "heading", (l) => d(l).dest.title, { area: "intro" }),
  field("lakeTitle", "destinations", "title", (l) => lakeTour[l].title, { area: "lakeTour" }),
  field("lakeLegend", "destinations", "heading", (l) => d(l).lake.legend, { area: "lakeTour" }),
  field("lakeNotice", "destinations", "note", (l) => lakeTour[l].notice, ml({ area: "lakeTour" })),
  field("lakeCta", "destinations", "button", (l) => d(l).lake.cta, { area: "lakeTour" }),
  field("experiencesKicker", "destinations", "kicker", (l) => d(l).experiences.eyebrow, { area: "experiences" }),
  field("experiencesTitle", "destinations", "title", (l) => d(l).experiences.title, ml({ area: "experiences" })),
  field("experiencesIntro", "destinations", "intro", (l) => d(l).experiences.intro, ml({ area: "experiences" })),
  field("experience1Title", "destinations", "title", (l) => d(l).experiences.items[0][0], { area: "experience", n: 1 }),
  field("experience1Body", "destinations", "text", (l) => d(l).experiences.items[0][1], ml({ area: "experience", n: 1 })),
  field("experience2Title", "destinations", "title", (l) => d(l).experiences.items[1][0], { area: "experience", n: 2 }),
  field("experience2Body", "destinations", "text", (l) => d(l).experiences.items[1][1], ml({ area: "experience", n: 2 })),
  field("experience3Title", "destinations", "title", (l) => d(l).experiences.items[2][0], { area: "experience", n: 3 }),
  field("experience3Body", "destinations", "text", (l) => d(l).experiences.items[2][1], ml({ area: "experience", n: 3 })),

  // Airport Express page
  field("expressName", "airportExpress", "kicker", (l) => x(l).expressName),
  field("expressTitle", "airportExpress", "title", (l) => x(l).expressTitle),
  field("expressIntro", "airportExpress", "intro", (l) => x(l).expressIntro, ml()),
  field("expressDirections", "airportExpress", "caption", (l) => x(l).directions),
  field("expressRequest", "airportExpress", "button", (l) => x(l).request),
  field("expressPickup", "airportExpress", "note", (l) => x(l).pickup, ml({ n: 1 })),
  field("expressFlightNote", "airportExpress", "note", (l) => x(l).flightNote, ml({ n: 2 })),

  // Lounges page
  field("loungeKicker", "lounges", "kicker", (l) => x(l).loungeKicker),
  field("loungeTitle", "lounges", "title", (l) => x(l).loungeTitle),
  field("loungeIntro", "lounges", "intro", (l) => x(l).loungeIntro, ml()),
  field("loungeStatus", "lounges", "status", (l) => x(l).loungeStatus),
  field("loungeImage1", "lounges", "caption", (l) => x(l).loungeImages[0], { area: "image", n: 1 }),
  field("loungeImage2", "lounges", "caption", (l) => x(l).loungeImages[1], { area: "image", n: 2 }),
  field("loungeImage3", "lounges", "caption", (l) => x(l).loungeImages[2], { area: "image", n: 3 }),
  field("loungeNote", "lounges", "note", (l) => x(l).loungeNote, ml()),
  field("loungeLink", "lounges", "link", (l) => d(l).loungeLink),

  // Careers page (the interest form itself is not editable here)
  field("careerKicker", "careers", "kicker", (l) => x(l).careerKicker),
  field("careerTitle", "careers", "title", (l) => x(l).careerTitle),
  field("careerIntro", "careers", "intro", (l) => x(l).careerIntro, ml()),
  field("careerOpenPositions", "careers", "heading", (l) => x(l).openPositions),
  field("careerNoPositions", "careers", "text", (l) => x(l).noPositions, ml()),

  // Journey planner (/estimate); the planner controls are not editable here
  field("plannerTitle", "planner", "title", (l) => d(l).planner.title, ml()),
  field("plannerTourLink", "planner", "link", (l) => d(l).planner.tourLink),

  // Request page (/quote)
  field("quoteTitle", "request", "title", (l) => d(l).form.title),
  field("heroPhone", "request", "phoneLabel", (l) => d(l).hero.phone),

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
  field("navTours", "navigation", "link", (l) => d(l).toursTitle, { n: 4 }),
  field("navAirportExpress", "navigation", "link", (l) => x(l).express, { n: 5 }),
  field("navLounges", "navigation", "link", (l) => x(l).lounges, { n: 6 }),
  field("navCareers", "navigation", "link", (l) => x(l).careers, { n: 7 }),
  field("navSafety", "navigation", "link", (l) => d(l).nav.safety, { n: 8 }),
  field("navAbout", "navigation", "link", (l) => d(l).nav.about, { n: 9 }),
  field("navHelipads", "navigation", "link", (l) => d(l).nav.helipads, { n: 10 }),
  field("navExplore", "navigation", "heading", (l) => x(l).company),
  field("navQuote", "navigation", "button", (l) => d(l).nav.quote),

  // Footer and contact details
  field("footerTagline", "footer", "tagline", (l) => d(l).foot.tagline, ml()),
  field("footerExplore", "footer", "heading", (l) => d(l).foot.explore, { area: "links", n: 1 }),
  field("footerCompany", "footer", "heading", (l) => d(l).foot.company, { area: "links", n: 2 }),
  field("footerFaqLink", "footer", "link", (l) => d(l).foot.faqLink, { area: "links", n: 1 }),
  field("footerPrivacyLink", "footer", "link", (l) => d(l).foot.privacyLink, { area: "links", n: 2 }),
  field("footerContactLink", "footer", "link", (l) => d(l).nav.contact, { area: "links", n: 3 }),
  field("footerContactHeading", "footer", "heading", (l) => d(l).foot.contact, { area: "contact" }),
  field("footerAddress", "footer", "address", (l) => d(l).foot.address, { area: "contact" }),
  field("contactPhone", "footer", "phone", () => "", { area: "contact", input: "tel" }),
  field("contactEmail", "footer", "email", () => "", { area: "contact", input: "email" }),

  // Search engines and link previews
  field("siteDescription", "search", "description", (l) => d(l).desc, ml()),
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
