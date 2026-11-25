// The six services of the Charter Services section, with the facts the company supplied (prices, times, places).
//
// Anything not supplied is not invented: the scenic tour has no price ("price on request"), and the air ambulance page makes
// no claim about certification, equipment, staff or 24/7 availability. Those are confirmed with each enquiry.

import type { Locale } from "@/lib/i18n";

export type CharterServiceId = "airport-express" | "air-ambulance" | "photo-film" | "scenic-tour" | "special-events" | "resort-transfers";

type L = Record<Locale, string>;
export type CharterService = {
  id: CharterServiceId;
  /** One short line for the photo tile (the full wording stays in `body`). */
  tagline: L;
  /** A photo already on the site (public/img). Replace the file to change it. With `video`, it is the video's poster. */
  image: string;
  imageAlt: L;
  /** CSS object-position for the photo in the tall tile (default: centre). */
  imagePosition?: string;
  /** A muted, looping video (public/films) shown instead of the photo; the photo stays as its poster. */
  video?: string;
  /** More photos for the card: it cross-fades through `image` and these on its own (components/sections/TileSlideshow). */
  gallery?: string[];
  title: L;
  body: L;
  /** Short facts shown as a list: label and value. */
  facts: { label: L; value: L }[];
  /** Named items shown as a list (airport sites, resorts, event types). */
  groups?: { label: L; items: L[] }[];
  /** A line that says what is not promised. */
  note: L;
  cta: L;
  /** The request form's service and optional destination for the button. */
  request: { service: "charter" | "photography" | "catering" | "transfers"; destination?: string };
};

export const resorts: L[] = [
  { mn: "Бутэлэ амралт", en: "Butèle Resort" },
  { mn: "Баатарваан амралт", en: "Baatarvan Resort" },
  { mn: "Тойлогт кемп", en: "Toilogt Camp" },
];

export const charterServices: CharterService[] = [
  {
    id: "airport-express",
    tagline: { mn: "Түгжрэлд биш, хотын төвд газардана.", en: "Land in the city, not in traffic." },
    image: "/img/ajet/ec145-apron-portrait.webp",
    gallery: ["/img/ajet/ec145-hangar.webp", "/img/ajet/ec145-ub-helipad.webp"],
    imageAlt: { mn: "Нисэх буудлын талбайд зогсож буй A-JET EC145", en: "The A-JET EC145 on the airport apron" },
    imagePosition: "50% 62%",
    title: { mn: "Нисэх буудлын шуурхай нислэг", en: "Airport Express" },
    body: {
      mn: "Онгоцноосоо буугаад 13–15 минутын дараа хотод ирнэ. Чингис хаан олон улсын нисэх буудал болон хотын буух талбайн хооронд хоёр чиглэлд нисдэг.",
      en: "Step off your flight and be in the city 13–15 minutes later. We fly between Chinggis Khaan International Airport and the city's helipads, in both directions.",
    },
    facts: [
      { label: { mn: "Үнэ", en: "Price" }, value: { mn: "$3,150", en: "$3,150" } },
      { label: { mn: "Нислэгийн хугацаа", en: "Flight time" }, value: { mn: "13–15 минут", en: "13–15 minutes" } },
    ],
    groups: [
      { label: { mn: "Нисэх буудлын талд", en: "Airport side" }, items: [
        { mn: "ZMCK — Чингис хаан олон улсын нисэх буудал", en: "ZMCK — Chinggis Khaan International Airport" },
        { mn: "Мөдөн хаан буух талбай", en: "Moduun Khaan Helipad" },
      ] },
      { label: { mn: "Хотын талд", en: "City side" }, items: [
        { mn: "Богд хан нисэх буудал (ZMBK)", en: "Bogd Khan Heliport (ZMBK)" },
        { mn: "Хиймори буух талбай", en: "Khiimori Helipad" },
        { mn: "Бага тэнгэр буух талбай", en: "Baga Tenger Helipad" },
      ] },
    ],
    note: {
      mn: "Чиглэл бүрийн нислэгийн хугацаа, үнийг хүсэлт бүрээр баталгаажуулна.",
      en: "Flight time and price are confirmed for each route and request.",
    },
    cta: { mn: "Хүсэлт илгээх", en: "Request this flight" },
    request: { service: "charter" },
  },
  {
    id: "air-ambulance",
    tagline: { mn: "Эмнэлгийн нислэгийг анхааралтай зохион байгуулна. Яаралтай дуудлагын шугам биш.", en: "Medical flights, arranged with care. Not an emergency dispatch line." },
    // Drone footage: the A-JET EC145 on the Intermed hospital rooftop helipad in Ulaanbaatar.
    image: "/img/ajet/emergency-intermed-poster.webp",
    video: "/films/emergency-intermed.mp4",
    imageAlt: { mn: "Интермед эмнэлгийн дээврийн буух талбайд буусан A-JET EC145", en: "The A-JET EC145 on the Intermed hospital rooftop helipad" },
    title: { mn: "Яаралтай тээвэр", en: "Emergency Transport" },
    body: {
      mn: "Хэн нэгнийг эмнэлгийн тусламжид шуурхай хүргэх шаардлага гарвал хаанаас, хаашаа, хэзээ гэдгээ бидэнд хэлээрэй. Эмнэлгийн тээврийн хүсэлт бүрийг манай баг нягталж, боломжийг тантай шууд баталгаажуулна.",
      en: "When someone needs to reach care quickly, tell us where from, where to and when. Our team reviews every medical transport request and confirms what is possible directly with you.",
    },
    facts: [],
    note: {
      mn: "Энэ нь яаралтай дуудлага биш. Амь нас эрсдэлд байвал яаралтай тусламжийн албанд шууд залгана уу. Баталгаажсан яаралтай утсыг энд нэмнэ.",
      en: "This is an enquiry, not emergency dispatch. If a life is at risk, call the emergency services directly. A verified emergency contact will be shown here once confirmed.",
    },
    cta: { mn: "Хүсэлт илгээх", en: "Send an enquiry" },
    request: { service: "charter" },
  },
  {
    id: "photo-film",
    tagline: { mn: "Монголыг цөөхөн хүний харсан өнцгөөс.", en: "Mongolia from an angle few ever see." },
    image: "/img/ajet/ec145-in-flight.webp",
    gallery: ["/img/ajet/ec145-lakeshore-rocks.webp", "/img/ajet/ec145-snow-expedition.webp"],
    imageAlt: { mn: "Тэнгэрт нисэж буй A-JET EC145", en: "The A-JET EC145 in flight" },
    imagePosition: "55% 50%",
    title: { mn: "Агаарын зураг авалт", en: "Aerial Filming" },
    body: {
      mn: "Кино баг, гэрэл зурагчид, брэндүүдэд зориулсан тогтвортой нислэг. Хотын дүр төрх, уудам тал, уулын гэрэл гэгээг хаанаас олохыг мэддэг багтай хамт.",
      en: "A steady platform for film crews, photographers and brands, with a crew that knows where to find the skyline, the open steppe and the mountain light.",
    },
    facts: [],
    note: { mn: "Үнийг зураг авалтын төслөөр тохиролцоно.", en: "The price is agreed per project." },
    cta: { mn: "Үнийн санал авах", en: "Request a quote" },
    request: { service: "photography" },
  },
  {
    id: "scenic-tour",
    tagline: { mn: "Хагас цаг. Хот, Цонжин болдог, Тэрэлж таны хөл доор.", en: "Half an hour. The city, Tsonjin Boldog and Terelj beneath you." },
    image: "/img/ajet/ec145-rooftop-sun.webp",
    gallery: ["/img/ajet/ec145-rooftop-clouds.webp", "/img/ajet/ec145-rooftop-snow.webp"],
    imageAlt: { mn: "Улаанбаатар хотын дээврийн буух талбай дахь A-JET EC145", en: "The A-JET EC145 on a rooftop helipad above Ulaanbaatar" },
    imagePosition: "55% 50%",
    title: { mn: "Улаанбаатар дээрээс", en: "Ulaanbaatar from Above" },
    body: {
      mn: "Улаанбаатарын дээгүүр хөөрч, Цонжин болдог дахь Чингис хааны хөшөөг өнгөрөн Тэрэлжийн хадат уулсын дээгүүр эргэнэ. Бүгд хагас цагийн дотор.",
      en: "Lift off over Ulaanbaatar, pass the Chinggis Khaan statue at Tsonjin Boldog and turn above the rock formations of Terelj, all within half an hour.",
    },
    facts: [
      { label: { mn: "Хугацаа", en: "Duration" }, value: { mn: "30 минут", en: "30 minutes" } },
      { label: { mn: "Чиглэл", en: "Route" }, value: { mn: "Улаанбаатар → Цонжин болдог → Тэрэлж", en: "Ulaanbaatar → Tsonjin Boldog → Terelj" } },
      { label: { mn: "Үнэ", en: "Price" }, value: { mn: "Үнийг лавлана уу", en: "Price on request" } },
    ],
    note: { mn: "Өдөр, зорчигчдын тоо, цаг агаарын нөхцөлөөс хамааран баталгаажуулна.", en: "Confirmed according to the date, passengers and weather." },
    cta: { mn: "Захиалгын хүсэлт", en: "Request this tour" },
    request: { service: "charter", destination: "Terelj" },
  },
  {
    id: "special-events",
    tagline: { mn: "Хэн ч мартахгүй ирэлт.", en: "An arrival no one forgets." },
    image: "/img/ajet/ec145-alpine-lake.webp",
    gallery: ["/img/ajet/ec145-forest-pad.webp", "/img/ajet/ec145-lake-allterrain.webp"],
    imageAlt: { mn: "Уулын нуурын эрэгт буусан A-JET EC145", en: "The A-JET EC145 landed beside a mountain lake" },
    imagePosition: "38% 50%",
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
    note: { mn: "Арга хэмжээ бүрийг хүсэлтээр тусад нь төлөвлөнө.", en: "Each event is planned individually from your request." },
    cta: { mn: "Хүсэлт илгээх", en: "Plan an event" },
    request: { service: "catering" },
  },
  {
    id: "resort-transfers",
    tagline: { mn: "Амралт тань хөөрөх мөчөөс эхэлнэ.", en: "Your holiday begins at take-off." },
    image: "/img/ajet/ec145-river-valley.webp",
    gallery: ["/img/ajet/ec145-forest-pad-side.webp", "/img/ajet/ec145-reindeer-camp.webp"],
    imageAlt: { mn: "Голын хөндий харсан толгод дээр буусан A-JET EC145", en: "The A-JET EC145 on a hilltop above a river valley" },
    imagePosition: "52% 50%",
    title: { mn: "Амралтын газар руу", en: "Resort Transfers" },
    body: {
      mn: "Урт замыг алгасаарай. Бид таныг амралтын газар, жуулчны баазад шууд буулгах тул амралтын эхний цаг тань замд биш, тэнд өнгөрнө.",
      en: "Skip the long drive. We land you at the resort or camp, so the first hour of your stay is spent there, not on the road.",
    },
    facts: [],
    groups: [{ label: { mn: "Чиглэл", en: "Destinations" }, items: resorts }],
    note: { mn: "Нислэгийн хугацаа, үнийг чиглэл бүрээр баталгаажуулна.", en: "Travel time and price are confirmed for each destination." },
    cta: { mn: "Хүсэлт илгээх", en: "Request a transfer" },
    request: { service: "transfers" },
  },
];

export const charterSectionText = {
  mn: { kicker: "Захиалгат нислэг", title: "Хаана газардахыг хүсэж байна вэ?", intro: "Хотоос нисэх буудал хүртэл 15 минут, цаг минут үнэтэй үед эмнэлгийн буух талбай, зам хүрдэггүй нуурын эрэг. Та мөчөө хэлээрэй, нислэгийг бид түүнд тааруулна." },
  en: { kicker: "Private charter", title: "Where would you like to land?", intro: "The airport in fifteen minutes, a hospital helipad when every minute matters, a lakeshore no road reaches. Tell us the moment; we plan the flight around it." },
} as const;

export const requestHref = (locale: Locale, request: CharterService["request"]) => {
  const query = new URLSearchParams({ service: request.service });
  if (request.destination) query.set("destination", request.destination);
  return `/${locale}/quote?${query}`;
};
