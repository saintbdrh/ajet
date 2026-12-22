// The eight services of the Charter Services section, with the facts the company supplied (prices, times, places).
//
// Anything not supplied is not invented: the scenic tour has no price ("price on request"), and the air ambulance page makes
// no claim about certification, equipment, staff or 24/7 availability. Those are confirmed with each enquiry.

import { resortPlaces } from "@/lib/flight-locations";
import type { Locale } from "@/lib/i18n";
import type { PartnerId } from "@/lib/partners";
import { registerUiText } from "@/lib/ui-text-registry";

/** A landing site's short name for the airport flight's route line ("ZMCK — Chinggis Khaan International Airport" → "Chinggis Khaan (ZMCK)",
 *  "Khiimori Helipad" → "Khiimori"). Sites come from the admin Routes screen; a name it cannot shorten stays whole. */
export function shortSite(name: string) {
  const coded = name.match(/^([A-Z]{4})\s*[—–-]\s*(.+)$/);
  const base = coded ? coded[2] : name;
  const short = base.replace(/\s+(олон улсын нисэх буудал|нисдэг тэрэгний буултын талбай|буух талбай|хэлипорт|International Airport|Airport|Helipad|Heliport)(?=\s*\(|$)/i, "").trim() || base;
  return coded ? `${short} (${coded[1]})` : short;
}

export type CharterServiceId = "airport-express" | "air-ambulance" | "photo-film" | "scenic-tour" | "special-events" | "resort-transfers" | "guest-transfers" | "hunting";

type L = Record<Locale, string>;

/** The three groups the Services section shows its tiles in (client brief, December 2026), in page order. */
export type CharterGroupId = "private" | "business" | "specialized";
export const charterGroups: { id: CharterGroupId; title: L }[] = [
  { id: "private", title: { mn: "Хувийн нислэг, аялал", en: "Private Charter & Experiences" } },
  { id: "business", title: { mn: "Бизнес ба тээвэр", en: "Business & Transportation" } },
  { id: "specialized", title: { mn: "Тусгай зориулалтын нислэг", en: "Specialized Aviation" } },
];

export type CharterService = {
  id: CharterServiceId;
  /** Which group of the Services section the tile sits in. */
  group: CharterGroupId;
  /** One short line for the photo tile (the full wording stays in `body`). */
  tagline: L;
  /** A photo already on the site (public/img). Replace the file to change it. With `video`, it is the video's poster. */
  image: string;
  imageAlt: L;
  /** More photos for the service's own page (public/img/ajet, each with its w800/w1200 copies). */
  gallery?: string[];
  /** CSS object-position for the photo in the tall tile (default: centre). */
  imagePosition?: string;
  /** A muted, looping video (public/films) shown instead of the photo; the photo stays as its poster. */
  video?: string;
  title: L;
  body: L;
  /** Short facts shown as a list: label and value. */
  facts: { label: L; value: L }[];
  /** Named items shown as a list (airport sites, resorts, event types). */
  groups?: { label: L; items: L[] }[];
  /** Medical partners the request can be sent to (air ambulance), shown with their logos (lib/partners.ts). */
  providers?: PartnerId[];
  /** The partner shown with its logo under "Partner" in the request pop-up and the service's page. */
  partner?: PartnerId;
  /** Logos shown in the tile's top-right corner, without a label (transparent PNGs in public/img/partners). */
  logos?: PartnerId[];
  /** Extra wording for the service's own page (/services/<id>): a longer headline, more paragraphs, a titled list (terms)
   *  and a line about the partner. Without it the page shows the tile's text, facts and lists. */
  details?: { heading?: L; paragraphs?: L[]; listTitle?: L; list?: L[]; partnerAbout?: L };
  /** A line that says what is not promised. */
  note: L;
  /** The request form's service and optional destination for the button. */
  request: { service: "charter" | "photography" | "catering" | "transfers"; destination?: string };
};

const resorts: L[] = resortPlaces.map((place) => ({ mn: place.mn, en: place.en }));

/** Photos for each resort's card in the resort transfer form, shown as a slideshow. Only photos the client supplied for that resort;
 *  a resort without any shows its name alone. Butele: client's winter set, December 2026. Toilogt, Baatarvan and Caravan: one photo
 *  each, supplied by the client on 14 December 2026. */
const resortPhotos: Partial<Record<(typeof resortPlaces)[number]["id"], string[]>> = {
  butele: ["/img/ajet/butele-winter-ec145.webp", "/img/ajet/butele-winter-aerial.webp", "/img/ajet/butele-winter-lodge.webp", "/img/ajet/butele-winter-deck.webp"],
  toilogt: ["/img/ajet/toilogt-camp.webp"],
  baatarvan: ["/img/ajet/baatarvan-resort.webp"],
  caravan: ["/img/ajet/caravan-resort.webp"],
};
/** The A-JET cars a guest can choose for a pick-up or drop-off (Guest Pick-up and Drop-off form), shown as cards with the car cut out on
 *  white (public/img/ajet/vehicles). Seat counts are not shown until A-JET confirms them; the team confirms the car with each request. */
export const transferVehicles: { id: "sprinter" | "suv"; name: L; kind: L; image: string }[] = [
  { id: "sprinter", name: { mn: "Mercedes-Benz Sprinter", en: "Mercedes-Benz Sprinter" }, kind: { mn: "Микроавтобус", en: "Van" }, image: "/img/ajet/vehicles/sprinter.webp" },
  { id: "suv", name: { mn: "BYD SUV", en: "BYD SUV" }, kind: { mn: "Жийп", en: "SUV" }, image: "/img/ajet/vehicles/byd-suv.webp" },
];

export const resortCards = resortPlaces.map((place) => ({ id: place.id, name: { mn: place.mn, en: place.en } as L, photos: resortPhotos[place.id] ?? [] }));

export const charterServices: CharterService[] = [
  {
    id: "airport-express",
    group: "business",
    tagline: { mn: "Түгжрэлд биш, хотын төвд газардана.", en: "Land in the city, not in traffic." },
    image: "/img/ajet/service-airport-express.webp",
    imageAlt: { mn: "Нар жаргах үеэр нисэх буудлын талбайд зогсож буй A-JET EC145, бүхээг рүү алхаж буй зорчигчид", en: "The A-JET EC145 on the airport apron at sunset, passengers walking to the cabin" },
    gallery: ["/img/ajet/ec145-apron-portrait.webp", "/img/ajet/ec145-ub-helipad.webp", "/img/ajet/ec145-hangar.webp", "/img/ajet/ec145-ub-helipad-pilot.webp", "/img/ajet/ec145-cabin.webp"],
    title: { mn: "Нисэх буудлын шуурхай нислэг", en: "Airport Express" },
    body: {
      mn: "Онгоцноосоо буугаад 13–15 минутын дараа хотод ирнэ. Чингис хаан олон улсын нисэх буудал болон хотын буух талбайн хооронд хоёр чиглэлд нисдэг.",
      en: "Step off your flight and be in the city 13–15 minutes later. We fly between Chinggis Khaan International Airport and the city's helipads, in both directions.",
    },
    facts: [
      { label: { mn: "Үнэ", en: "Price" }, value: { mn: "$3,150", en: "$3,150" } },
      { label: { mn: "Нислэгийн хугацаа", en: "Flight time" }, value: { mn: "13–15 минут", en: "13–15 minutes" } },
      { label: { mn: "Урьдчилан мэдэгдэх", en: "Notice" }, value: { mn: "Хамгийн багадаа 3 цагийн өмнө", en: "At least 3 hours ahead" } },
    ],
    groups: [
      { label: { mn: "Нисэх буудлын талд", en: "Airport side" }, items: [
        { mn: "ZMCK — Чингис хаан олон улсын нисэх буудал", en: "ZMCK — Chinggis Khaan International Airport" },
        { mn: "Мөдөн хаан буух талбай", en: "Moduun Khaan Helipad" },
      ] },
      // Shown from the admin Routes screen's landing sites (getCharterServices); these built-in names match lib/experiences.ts expressSites.
      { label: { mn: "Хотын талд", en: "City side" }, items: [
        { mn: "Богд хан хэлипорт (ZMBK)", en: "Bogd Khan Heliport (ZMBK)" },
        { mn: "Хийморь нисдэг тэрэгний буултын талбай", en: "Khiimori Helipad" },
        { mn: "Бага тэнгэр нисдэг тэрэгний буултын талбай", en: "Baga Tenger Helipad" },
      ] },
    ],
    note: {
      mn: "Чиглэл бүрийн нислэгийн хугацаа, үнийг хүсэлт бүрээр баталгаажуулна.",
      en: "Flight time and price are confirmed for each route and request.",
    },
    request: { service: "charter" },
  },
  {
    id: "air-ambulance",
    group: "specialized",
    tagline: { mn: "SOS Медика Монгол болон Интермед эмнэлэгтэй хамтарсан эмнэлгийн нислэг.", en: "Medical flights with SOS Medica Mongolia and Intermed Hospital." },
    // Drone footage: the A-JET EC145 on the Intermed hospital rooftop helipad in Ulaanbaatar.
    image: "/img/ajet/emergency-intermed-poster.webp",
    video: "/films/emergency-intermed.mp4",
    imageAlt: { mn: "Интермед эмнэлгийн дээврийн буух талбайд буусан A-JET EC145", en: "The A-JET EC145 on the Intermed hospital rooftop helipad" },
    gallery: ["/img/ajet/service-air-ambulance.webp", "/img/ajet/ec145-rooftop.webp", "/img/ajet/ec145-rooftop-clouds.webp", "/img/ajet/ec145-hangar.webp"],
    title: { mn: "Эмнэлгийн тээвэр", en: "Medical Transport" },
    body: {
      mn: "Хэн нэгнийг эмнэлгийн тусламжид шуурхай хүргэх шаардлага гарвал хаанаас, хаашаа, хэзээ гэдгээ бидэнд хэлээрэй. Эмнэлгийн тээврийн хүсэлт бүрийг манай баг нягталж, боломжийг тантай шууд баталгаажуулна.",
      en: "When someone needs to reach care quickly, tell us where from, where to and when. Our team reviews every medical transport request and confirms what is possible directly with you.",
    },
    facts: [
      // Only the medical notice time here: the 3 hours' notice is for the airport service and sits on that card (airport-express).
      { label: { mn: "Яаралтай, түргэн тусламж", en: "Emergency / ambulance" }, value: { mn: "30 минутын өмнө мэдэгдэх", en: "30 minutes' notice" } },
    ],
    providers: ["sos", "intermed"],
    logos: ["sos", "intermed"],
    note: {
      mn: "Энэ нь яаралтай дуудлага биш. Амь нас эрсдэлд байвал яаралтай тусламжийн албанд шууд залгана уу. Баталгаажсан яаралтай утсыг энд нэмнэ.",
      en: "This is an enquiry, not emergency dispatch. If a life is at risk, call the emergency services directly. A verified emergency contact will be shown here once confirmed.",
    },
    request: { service: "charter" },
  },
  {
    id: "photo-film",
    group: "specialized",
    tagline: { mn: "Монголыг цөөхөн хүний харсан өнцгөөс.", en: "Mongolia from an angle few ever see." },
    image: "/img/ajet/service-photo-film.webp",
    imageAlt: { mn: "Хээр талын дээгүүр нисэж буй A-JET EC145-ийн нээлттэй хаалганаас зураг авалт хийж буй оператор", en: "A camera operator filming from the open door of the A-JET EC145 over the steppe" },
    gallery: ["/img/ajet/ec145-in-flight.webp", "/img/ajet/ec145-lakeshore-rocks.webp", "/img/ajet/ec145-snow-expedition.webp", "/img/ajet/ec145-river-valley.webp", "/img/ajet/ec145-alpine-lake.webp"],
    title: { mn: "Агаарын зураг авалт", en: "Aerial Filming" },
    body: {
      mn: "Кино баг, гэрэл зурагчид, брэндүүдэд зориулсан тогтвортой нислэг. Хотын дүр төрх, уудам тал, уулын гэрэл гэгээг хаанаас олохыг мэддэг багтай хамт.",
      en: "A steady platform for film crews, photographers and brands, with a crew that knows where to find the skyline, the open steppe and the mountain light.",
    },
    facts: [],
    note: { mn: "Үнийг зураг авалтын төслөөр тохиролцоно.", en: "The price is agreed per project." },
    partner: "march-nine",
    // Shown under the March Nine logo in the service's pop-up and page (22 December 2026).
    details: { partnerAbout: { mn: "Агаарын зураг авалтыг мэргэжлийн March Nine студитэй хамтран хийдэг.", en: "We film together with March Nine, a professional photo and film studio." } },
    request: { service: "photography" },
  },
  {
    id: "scenic-tour",
    group: "private",
    tagline: { mn: "30 минутаас 1 цаг. Хот, Цонжин болдог, хүсвэл Тэрэлж таны хөл доор.", en: "30 minutes to an hour. The city, Tsonjin Boldog and, if you like, Terelj beneath you." },
    image: "/img/ajet/service-scenic-tour.webp",
    imageAlt: { mn: "Нар жаргах үеэр Улаанбаатар хотын дээгүүр нисэж буй A-JET EC145", en: "The A-JET EC145 flying over Ulaanbaatar at sunset" },
    gallery: ["/img/ajet/ec145-rooftop-sun.webp", "/img/ajet/ec145-rooftop-clouds.webp", "/img/ajet/ec145-rooftop-snow.webp", "/img/ajet/ec145-river-valley.webp", "/img/ajet/ec145-cabin.webp"],
    title: { mn: "Улаанбаатар дээрээс", en: "Ulaanbaatar from Above" },
    body: {
      mn: "Улаанбаатарын дээгүүр хөөрч, Цонжин болдог дахь Чингис хааны хөшөөг өнгөрнө. Хүсвэл Тэрэлжийн хадат уулсын дээгүүр эргэнэ. 30 минут эсвэл 1 цагийн нислэг.",
      en: "Lift off over Ulaanbaatar and pass the Chinggis Khaan statue at Tsonjin Boldog. Add the rock formations of Terelj if you like. A 30-minute or one-hour flight.",
    },
    facts: [
      { label: { mn: "Хугацаа", en: "Duration" }, value: { mn: "30 минут – 1 цаг", en: "30 minutes – 1 hour" } },
      { label: { mn: "Чиглэл", en: "Route" }, value: { mn: "Улаанбаатар → Цонжин болдог (→ Тэрэлж)", en: "Ulaanbaatar → Tsonjin Boldog (→ Terelj)" } },
      { label: { mn: "Үнэ", en: "Price" }, value: { mn: "Үнийг лавлана уу", en: "Price on request" } },
    ],
    note: {
      mn: "Сонгосон байршилд газардаж, буцаж ирэх нийт хугацаа 1 цаг хүртэл үргэлжилж болно. Өдөр, зорчигчдын тоо, цаг агаарын нөхцөлөөс хамааран баталгаажуулна.",
      en: "Landing at the place you choose and flying back can take up to 1 hour in total. Confirmed according to the date, passengers and weather.",
    },
    request: { service: "charter", destination: "Terelj" },
  },
  {
    id: "special-events",
    group: "private",
    tagline: { mn: "Хэн ч мартахгүй ирэлт.", en: "An arrival no one forgets." },
    image: "/img/ajet/service-special-events.webp",
    imageAlt: { mn: "Уулын оройд лааны гэрэлтэй ширээний дэргэд зогсох хос, ард нь буусан A-JET EC145", en: "A couple beside a candlelit table on a mountain ridge, the A-JET EC145 landed behind them" },
    gallery: ["/img/ajet/ec145-alpine-lake.webp", "/img/ajet/ec145-forest-pad.webp", "/img/ajet/ec145-lake-allterrain.webp", "/img/ajet/ec145-cabin.webp"],
    title: { mn: "Онцгой мөчүүд", en: "Celebrations" },
    body: {
      mn: "Уулсын дээгүүр гэрлэх санал тавих, хуримандаа нисэж ирэх, зөвхөн та хоёрын мэдэх газарт ойгоо тэмдэглэх. Нислэг, цаг хугацаа, хоолны үйлчилгээг таны мөчид тааруулж төлөвлөнө.",
      en: "A proposal above the mountains, a wedding arrival, an anniversary somewhere only the two of you know. We plan the flight, the timing and the catering around your moment.",
    },
    facts: [],
    groups: [{
      label: { mn: "Төрөл", en: "Occasions" },
      items: [
        { mn: "Хурим", en: "Weddings" },
        { mn: "Ой, тэмдэглэлт өдөр", en: "Anniversaries and celebrations" },
        { mn: "Тансаг хоолны үйлчилгээ", en: "Luxury catering" },
      ],
    }],
    // The Apollo Restaurant & Lounge provides the catering, in the client's own words (4 December 2026).
    partner: "apollo",
    details: {
      partnerAbout: {
        mn: "2024 онд үүсгэн байгуулагдсан Apollo ресторан нь Газар дундын тэнгисийн хоолны баялаг уламжлал, орчин үеийн хоолны урлагийг хослуулсан Mediterranean Fusion концепцтой танд хоол үйлчилгээний сервисийг санал болгож байна.",
        en: "Founded in 2024, The Apollo Restaurant brings the rich traditions of Mediterranean cooking together with modern culinary art in a Mediterranean Fusion concept, and offers you its catering service.",
      },
    },
    note: { mn: "Арга хэмжээ бүрийг хүсэлтээр тусад нь төлөвлөнө.", en: "Each event is planned individually from your request." },
    request: { service: "catering" },
  },
  {
    id: "resort-transfers",
    group: "private",
    tagline: { mn: "Амралт тань хөөрөх мөчөөс эхэлнэ.", en: "Your holiday begins at take-off." },
    // Butele Resort in winter only (photos supplied by the client, December 2026). The main photo is the one of the client's
    // "Өвлийн онцгой аялал" poster (4 December 2026), cropped without its text: the EC145 in the snow before the cabins.
    image: "/img/ajet/service-resort-transfers.webp",
    imageAlt: { mn: "A-JET EC145-аас гэр амралтын газар руу алхаж буй зочид", en: "Guests walking from the A-JET EC145 to a ger resort and lodge" },
    // Then Toilogt Camp, Baatarvan Resort and Caravan Resort, in the order the client gave them (14 December 2026).
    gallery: ["/img/ajet/butele-winter-ec145.webp", "/img/ajet/butele-winter-aerial.webp", "/img/ajet/butele-winter-lodge.webp", "/img/ajet/butele-winter-deck.webp",
      "/img/ajet/toilogt-camp.webp", "/img/ajet/baatarvan-resort.webp", "/img/ajet/caravan-resort.webp"],
    logos: ["butele"],
    title: { mn: "Амралтын газар руу", en: "Resort Transfers" },
    body: {
      mn: "Урт замыг алгасаарай. Бид таныг амралтын газар, жуулчны баазад шууд буулгах тул амралтын эхний цаг тань замд биш, тэнд өнгөрнө.",
      en: "Skip the long drive. We land you at the resort or camp, so the first hour of your stay is spent there, not on the road.",
    },
    facts: [],
    groups: [
      { label: { mn: "Чиглэл", en: "Destinations" }, items: resorts },
      // The client asked for the car and the two food options (breakfast or a meal) to be shown (4 December 2026).
      { label: { mn: "Нислэгтэй хамт", en: "With your flight" }, items: [
        { mn: "Автомашинаар тосох, хүргэх", en: "Pick-up and drop-off by car" },
        { mn: "Хоол: өглөөний цай эсвэл үндсэн хоол", en: "Food: breakfast or a main meal" },
      ] },
    ],
    // The food is served by The Apollo Restaurant & Lounge, in the client's own words.
    partner: "apollo",
    details: {
      partnerAbout: {
        mn: "2024 онд үүсгэн байгуулагдсан Apollo ресторан нь Газар дундын тэнгисийн хоолны баялаг уламжлал, орчин үеийн хоолны урлагийг хослуулсан Mediterranean Fusion концепцтой танд хоол үйлчилгээний сервисийг санал болгож байна.",
        en: "Founded in 2024, The Apollo Restaurant brings the rich traditions of Mediterranean cooking together with modern culinary art in a Mediterranean Fusion concept, and offers you its catering service.",
      },
    },
    note: { mn: "Нислэгийн хугацаа, үнийг чиглэл бүрээр баталгаажуулна.", en: "Travel time and price are confirmed for each destination." },
    request: { service: "transfers" },
  },
  {
    // Added at the client's request (December 2026): ground pick-up and drop-off in the company's Mercedes-Benz Sprinter.
    // The client's own photos (public/img/ajet/sprinter-*), lightly graded and cropped for the web.
    id: "guest-transfers",
    group: "business",
    tagline: { mn: "Нислэгийн өмнө, дараа A-JET-ийн автомашинаар тосож, хүргэнэ.", en: "Met and driven in an A-JET car, before and after your flight." },
    image: "/img/ajet/sprinter-rear.webp",
    imageAlt: { mn: "A-JET-ийн хар өнгийн Mercedes-Benz Sprinter", en: "The black A-JET Mercedes-Benz Sprinter" },
    gallery: ["/img/ajet/sprinter-side-left.webp", "/img/ajet/sprinter-side-right.webp", "/img/ajet/ec145-ub-helipad.webp"],
    imagePosition: "50% 55%",
    title: { mn: "Зочин тосох, хүргэх үйлчилгээ", en: "Guest Pick-up and Drop-off" },
    body: {
      mn: "A-JET Aviation нь захиалгат нислэгийн зочдыг Mercedes-Benz Sprinter эсвэл BYD жийпээр тосож, нисдэг тэрэгний буух талбай, зочид буудал болон тохиролцсон байршилд хүргэнэ.",
      en: "A-JET Aviation meets charter flight guests in a Mercedes-Benz Sprinter or a BYD SUV and drives them to the helipad, their hotel or an agreed location.",
    },
    facts: [],
    groups: [{
      label: { mn: "Хүргэх газар", en: "Drop-off" },
      items: [
        { mn: "Нисдэг тэрэгний буух талбай", en: "Helipad" },
        { mn: "Зочид буудал", en: "Hotel" },
        { mn: "Тохиролцсон байршил", en: "Agreed location" },
      ],
    }],
    note: { mn: "Тосох цаг, байршлыг хүсэлт бүрээр баталгаажуулна.", en: "Pick-up time and place are confirmed for each request." },
    request: { service: "transfers" },
  },
  {
    // Added at the client's request (December 2026), with Mongol Tour as the partner. The full wording is on its page (details).
    id: "hunting",
    group: "private",
    tagline: { mn: "Алслагдсан бүс рүү хүргэж, аяллын дараа тосож авна.", en: "Flown out to remote country, collected when the trip is done." },
    image: "/img/ajet/ec145-steppe-storm.webp",
    imageAlt: { mn: "Алслагдсан хээр талд буусан A-JET EC145", en: "The A-JET EC145 landed on the remote steppe" },
    gallery: ["/img/ajet/ec145-snow-expedition.webp", "/img/ajet/ec145-reindeer-camp.webp", "/img/ajet/ec145-river-valley.webp"],
    imagePosition: "40% 60%",
    title: { mn: "Ан агнуурын аялал", en: "Helicopter Charter for Hunting Trips" },
    body: {
      mn: "Ан агнуурын аяллаар зорчих үйлчлүүлэгчдийг алслагдсан бүсийн зөвшөөрөгдсөн буух цэг хүртэл хүргэж, аяллын дараа урьдчилан тохиролцсон газраас тосож авна.",
      en: "We fly hunting parties to an approved landing point in a remote area and collect them from a pre-arranged place after the trip.",
    },
    facts: [],
    partner: "mongol-tour",
    logos: ["mongol-tour"],
    // The client's own wording for the page (December 2026).
    details: {
      heading: { mn: "Ан агнуурын аяллын нисдэг тэрэгний чартер", en: "Helicopter Charter for Hunting Trips" },
      paragraphs: [
        {
          mn: "Алслагдсан бүсийн зөвшөөрөгдсөн буух цэгт хүргэж, аяллын дараа урьдчилан тохиролцсон газраас тосох захиалгат нислэг.",
          en: "We arrange charter flights to approved landing points in remote areas, then collect guests from a location agreed in advance.",
        },
        {
          mn: "Нислэгийн маршрут, буух цэг, хуваарийг цаг агаар, нислэгийн аюулгүй ажиллагааны нөхцөл болон тухайн бүсэд мөрдөх шаардлагад нийцүүлэн төлөвлөнө. Тусгай хамгаалалттай газар нутагт буух хүсэлтийг тухайн бүсийн дэглэм болон эрх бүхий байгууллагаас шаардсан зөвшөөрөлд үндэслэн шийдвэрлэнэ.",
          en: "Routes, landing points and schedules are planned around the weather, flight safety conditions and the rules in force in each area. Requests to land in specially protected areas are decided according to that area's regulations and the permits required by the competent authorities.",
        },
      ],
      listTitle: { mn: "Үйлчилгээний нөхцөл", en: "Terms of service" },
      list: [
        { mn: "Үйлчилгээ нь зорчигчийг хүргэх, тосож авах тээврээр хязгаарлагдана.", en: "The service is limited to flying passengers out and collecting them." },
        { mn: "Үйлчлүүлэгч эсвэл аялал зохион байгуулагч нь ан агнууртай холбоотой шаардлагатай зөвшөөрөл, баримт бичгийг бүрдүүлнэ.", en: "The client or the trip organiser obtains the permits and documents required for hunting." },
        { mn: "Нислэгийн захиалгыг шаардлагатай зөвшөөрөл, буух цэг болон нислэгийн боломжийг нягталсны дараа баталгаажуулна.", en: "A booking is confirmed once the required permits, the landing point and the flight's feasibility have been checked." },
      ],
      partnerAbout: { mn: "\"Монгол Тур\" ХХК нь 1993 оноос хойш Монгол орны олзворын ан агнуурын салбарт үйл ажиллагаа явуулж байна.", en: "Mongol Tour LLC has worked in Mongolia's trophy hunting sector since 1993." },
    },
    note: {
      mn: "Нислэгийн захиалгыг шаардлагатай зөвшөөрөл, буух цэг болон нислэгийн боломжийг нягталсны дараа баталгаажуулна.",
      en: "A booking is confirmed once the required permits, the landing point and the flight's feasibility have been checked.",
    },
    request: { service: "charter" },
  },
];

/** Built-in wording of the section and the service pages. Editors change it on the admin Text screen (lib/cms-fields.ts, group
 *  "servicePages"); pages read it as cms.charter* / cms.servicePage*. */
export const charterSectionText = {
  mn: { title: "Таныг нисгэх зургаан арга.", book: "Захиалах", facts: "Товч мэдээлэл", photos: "Зургууд", more: "Бусад үйлчилгээ" },
  en: { title: "Six ways we take you flying.", book: "Book now", facts: "At a glance", photos: "Photos", more: "Other services" },
} as const;

// ---- Editing (admin Services screen) ----------------------------------------------------------------------------------------
//
// The eight services above are the built-in version. An editor can change each one's wording, photo or film, gallery, facts and
// lists, its group, its place in the list and whether it is shown (table charter_services, lib/charter-services-store.ts). What
// stays in code: the id (it decides which request form opens), the request type, and the partners and their logos.

export type ServiceContent = {
  group: CharterGroupId;
  title: L; tagline: L; body: L; note: L;
  /** A photo, or with `video` the film's poster. A built-in /img/ file or a finished upload. */
  image: string; imageAlt: L; focalX: number; focalY: number;
  video: string | null;
  gallery: string[];
  facts: { label: L; value: L }[];
  groups: { label: L; items: L[] }[];
  /** The service's own page. Empty values fall back to the tile's text (see CharterServicePage). */
  details: { heading: L; paragraphs: L[]; listTitle: L; list: L[]; partnerAbout: L };
};

const noText: L = { mn: "", en: "" };
const focalOf = (position?: string) => {
  const match = /^(\d{1,3})% (\d{1,3})%$/.exec(position ?? "");
  return match ? { focalX: Number(match[1]), focalY: Number(match[2]) } : { focalX: 50, focalY: 50 };
};
const filled = (value: L): L | undefined => (value.mn.trim() || value.en.trim() ? value : undefined);

/** A service as the editor sees it (the built-in one when nothing was saved). */
export function contentOf(service: CharterService): ServiceContent {
  return {
    group: service.group, title: service.title, tagline: service.tagline, body: service.body, note: service.note,
    image: service.image, imageAlt: service.imageAlt, ...focalOf(service.imagePosition), video: service.video ?? null,
    gallery: service.gallery ?? [], facts: service.facts, groups: service.groups ?? [],
    details: {
      heading: service.details?.heading ?? noText, paragraphs: service.details?.paragraphs ?? [], listTitle: service.details?.listTitle ?? noText,
      list: service.details?.list ?? [], partnerAbout: service.details?.partnerAbout ?? noText,
    },
  };
}

/** The built-in service with an editor's saved version applied. Id, request type and partners always come from the built-in one. */
export function withContent(base: CharterService, content: ServiceContent): CharterService {
  return {
    ...base,
    group: content.group, title: content.title, tagline: content.tagline, body: content.body, note: content.note,
    image: content.image, imageAlt: content.imageAlt, imagePosition: `${content.focalX}% ${content.focalY}%`,
    video: content.video ?? undefined, gallery: content.gallery, facts: content.facts, groups: content.groups,
    details: {
      heading: filled(content.details.heading), paragraphs: content.details.paragraphs, listTitle: filled(content.details.listTitle),
      list: content.details.list, partnerAbout: filled(content.details.partnerAbout),
    },
  };
}

export const isCharterServiceId = (value: unknown): value is CharterServiceId => charterServices.some((service) => service.id === value);

/** Built-in photos and films of the services (public/img, public/films): always allowed when saving, uploads must be finished. */
export const builtInServiceMedia: ReadonlySet<string> = new Set(
  charterServices.flatMap((service) => [service.image, service.video, ...(service.gallery ?? [])]).filter((key): key is string => !!key),
);

/** The service's own page (app/[locale]/services/[service]), which every tile links to. */
export const servicePath = (locale: Locale, id: CharterServiceId) => `/${locale}/services/${id}`;

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("charterSection", charterSectionText);
