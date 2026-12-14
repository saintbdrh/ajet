// "All other text" on the admin Text screen: every string of the registered dictionaries (lib/ui-text-registry.ts) that is wording,
// minus the ones the Text screen already offers as a named field (lib/cms-fields.ts), so no text has two places to edit it.
// Imports every dictionary module, so only the admin screen and the admin routes load it; public pages use the registry alone.
import "@/lib/i18n";
import "@/lib/ui-text";
import "@/lib/home-copy";
import "@/lib/section-copy";
import "@/lib/journey";
import "@/lib/experiences";
import "@/lib/lake-tour";
import "@/lib/shop-types";
import "@/lib/work-text";
import "@/lib/privacy";
import "@/lib/safety-maintenance";
import "@/lib/communication";
import "@/lib/planner";
import "@/lib/charter-services";
import "@/lib/text/hero-booking";
import "@/lib/text/booking-page";
import "@/lib/text/charter-form";
import "@/lib/text/quick-book";
import "@/lib/text/service-request";
import "@/lib/text/location-picker";
import "@/lib/text/trip-dates";
import "@/lib/text/trip-time";
import "@/lib/text/date-picker";
import "@/lib/text/map-picker";
import "@/lib/text/quote-form";
import "@/lib/text/quote-response";
import "@/lib/text/page-text";
import "@/lib/text/planner-ui";
import "@/lib/company-stats";
import "@/lib/partners";
import "@/lib/place-photos";
import "@/lib/flight-locations";
import { cmsFields } from "@/lib/cms-fields";
import type { Locale } from "@/lib/i18n";
import { registeredUiText } from "@/lib/ui-text-registry";

type L = Record<Locale, string>;
/** Where each dictionary shows on the site, as the admin sees it. */
export const uiTextSections: Record<string, L> = {
  pageText: { mn: "Цэс, жижиг текстүүд (дээд цэс, товч, тэмдэглэл)", en: "Menus and small text (top menu, buttons, notes)" },
  heroBooking: { mn: "Захиалгын мөр (нүүр, хүсэлтийн хуудас)", en: "Booking bar (home and request page)" },
  bookingPage: { mn: "Хүсэлтийн хуудас: таны мэдээлэл, таны аялал", en: "Request page: your details, your trip" },
  locationPicker: { mn: "Газар сонгох (аймаг, сум)", en: "Place picker (aimags, soums)" },
  mapPicker: { mn: "Газрын зураг дээр цэг сонгох", en: "Choosing a point on the map" },
  tripDates: { mn: "Огноо сонгох", en: "Date picker" },
  tripTime: { mn: "Хөөрөх цаг сонгох", en: "Departure time picker" },
  datePicker: { mn: "Хуанли", en: "Calendar" },
  charterForm: { mn: "Нислэг захиалах цонх", en: "Charter booking pop-up" },
  quickBook: { mn: "Шуурхай захиалга", en: "Quick booking" },
  serviceRequest: { mn: "Үйлчилгээ тус бүрийн хүсэлтийн маягт", en: "Per-service request forms" },
  quoteForm: { mn: "Алхамтай хүсэлтийн маягт", en: "Step request form" },
  quoteResponse: { mn: "Үйлчлүүлэгчийн үнийн саналын хуудас", en: "Client's offer page" },
  site: { mn: "Сайтын ерөнхий текст (цэс, хуудаснууд, маягт)", en: "Site-wide text (menus, pages, forms)" },
  buttons: { mn: "Товч, туслах текст", en: "Buttons and helper text" },
  home: { mn: "Нүүр хуудасны хэсгүүд", en: "Home page sections" },
  servicesPage: { mn: "Үйлчилгээний хуудас", en: "Services page" },
  plan: { mn: "Аялал төлөвлөх", en: "Plan your journey" },
  blogPage: { mn: "Мэдээллийн хуудас", en: "News page" },
  blog: { mn: "Мэдээлэл", en: "News" },
  homeLake: { mn: "Хагийн Хар нуурын карт", en: "Khagiin Khar Lake card" },
  fleet: { mn: "Нисэх парк", en: "Fleet" },
  journey: { mn: "Аяллын төрөл, үйлчилгээ", en: "Journeys and services" },
  vehicleRental: { mn: "Машин түрээс", en: "Vehicle rental" },
  experiences: { mn: "Аяллын санаанууд", en: "Experiences" },
  lakeTour: { mn: "Хагийн Хар нуурын аялал", en: "Khagiin Khar Lake tour" },
  shop: { mn: "Мерч дэлгүүр, лоунж, сагс", en: "Merch shop, lounge, cart" },
  work: { mn: "Бидэнтэй хамтран ажиллах", en: "Work with us" },
  privacy: { mn: "Нууцлалын бодлого", en: "Privacy policy" },
  safetyMaintenance: { mn: "Аюулгүй байдал, засвар үйлчилгээ", en: "Safety and maintenance" },
  communication: { mn: "Хүсэлтийн хуудасны зөвлөмж", en: "Request page guidance" },
  journeyIdeas: { mn: "Аяллын санаа (хүсэлтийн хуудас)", en: "Journey ideas (request page)" },
  planner: { mn: "Аяллын төлөвлөгч", en: "Journey planner" },
  charterSection: { mn: "Үйлчилгээний хэсэг", en: "Services section" },
  companyStats: { mn: "Тоон үзүүлэлтийн тайлбар", en: "Company stats captions" },
  partners: { mn: "Хамтрагчдын үүрэг", en: "Partner roles" },
  placePhotos: { mn: "Газрын зургийн тайлбар", en: "Place photo descriptions" },
  nightNote: { mn: "Шөнийн нислэгийн тэмдэглэл", en: "Night flight note" },
  plannerUi: { mn: "Аяллын төлөвлөгч, газрын зураг (/estimate)", en: "Journey planner and its map (/estimate)" },
};

/** languages: the ones the string exists in (the Mongolian weekday names have no English twin). */
export type UiTextField = { key: string; source: string; defaults: L; multiline: boolean; languages: Locale[] };

const hasLetter = /\p{L}/u;
const looksLikeData = (text: string) => /^(\/|https?:|mailto:|tel:|#|\+?\d)/.test(text) || /^[a-z0-9_.-]+$/.test(text) || /^\S+@\S+\.\S+$/.test(text);
const isWording = (text: string) => hasLetter.test(text) && !looksLikeData(text.trim());
const pair = (defaults: L) => `${defaults.mn}\u0000${defaults.en}`;
const namedFields = new Set(cmsFields.map((field) => pair(field.defaults)));
const sections = Object.keys(uiTextSections);
const sectionOrder = (source: string) => { const index = sections.indexOf(source); return index < 0 ? sections.length : index; };

export const uiTextFields: UiTextField[] = registeredUiText()
  .filter((leaf) => (isWording(leaf.defaults.mn) || isWording(leaf.defaults.en)) && !namedFields.has(pair(leaf.defaults)))
  .map((leaf) => ({
    key: leaf.key, source: leaf.source, defaults: leaf.defaults, multiline: Math.max(leaf.defaults.mn.length, leaf.defaults.en.length) > 90,
    languages: (["mn", "en"] as const).filter((language) => leaf.refs[language]),
  }))
  // Grouped in the order of uiTextSections (booking bar first), strings keeping their dictionary order inside a group.
  .sort((a, b) => sectionOrder(a.source) - sectionOrder(b.source));

const keys: ReadonlySet<string> = new Set(uiTextFields.map((field) => field.key));
export const isUiTextKey = (key: string) => keys.has(key);
export const uiTextSection = (locale: Locale, source: string) => uiTextSections[source]?.[locale] ?? source;
