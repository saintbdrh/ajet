// Every fixed photo on the public pages, as an editable photo slot (browser-safe, no database imports).
//
// Before these slots existed, only ten photos could be changed from the editor; the rest were file names in
// the page code. Each entry here is one photo a visitor sees. Its value starts as the file that used to be in
// the code, so nothing on the site changes until an editor replaces a photo. Pages read a slot through
// `photoOf(slots, key)` (lib/photos.ts); the on-site editor finds the <img> by its `data-slot` attribute.
//
// To make another photo editable: add an entry here (key: lowercase letters, digits and hyphens), render it
// with `photoOf` where the page shows it, and add its label to `photoLabels`.
import type { MediaSlot } from "@/lib/media";

type Seed = { key: string; image: string; poster?: string; x?: number; y?: number; mn: string; en: string };

const slot = ({ key, image, poster, x = 50, y = 50, mn, en }: Seed): MediaSlot => ({
  key, imageKey: image, posterKey: poster ?? null, focalX: x, focalY: y, alt: { mn, en }, creditText: "", creditUrl: "",
});

export const siteSlotDefaults: MediaSlot[] = [
  // Home page
  // (The slots of the removed home sections, home-aircraft, home-why-*, home-cabin, home-journey-*, home-signature-* and home-plan,
  // went with them in December 2026.)
  // The hero film from the client (ROX × A-JET, December 2026): the 30s cut without its black gaps and closing logo card, letterbox
  // trimmed, no sound. Its AV1 copy is listed in lib/media.ts; the poster is its first frame.
  slot({ key: "home-hero", image: "/img/ajet/ajet-hero.mp4", poster: "/img/ajet/ajet-hero-poster.webp", mn: "Монголын цастай уул, тал нутаг дахь A-JET-ийн EC145", en: "The A-JET EC145 in Mongolia's snowy mountains and steppe" }),

  // Home page: the aircraft band, the destination cards, the six services and the helipad cards (December 2026). Each starts as the
  // picture the page showed before; the service rows and the resort card follow the Services screen's photo until a slot is saved.
  // The aircraft band opens on the lake photo, then the cabin and close views of the helicopter (23 December 2026).
  slot({ key: "home-fleet-1", image: "/img/ajet/ec145-lakeshore-rocks.webp", mn: "Нуурын хадан эрэгт буусан A-JET EC145", en: "The A-JET EC145 on a rocky lakeshore" }),
  slot({ key: "home-fleet-2", image: "/img/ajet/ec145-cabin-seats.webp", y: 25, mn: "A-JET-ийн тэмдэгтэй цагаан арьсан суудалтай EC145-ийн бүхээг", en: "The A-JET EC145 cabin with white leather seats bearing the A-JET mark" }),
  slot({ key: "home-fleet-4", image: "/img/ajet/ec145-apron-portrait.webp", y: 56, mn: "Зогсоол дээрх A-JET EC145", en: "The A-JET EC145 on the apron" }),
  slot({ key: "home-fleet-5", image: "/img/ajet/ec145-steppe-storm.webp", mn: "Шуурганы өмнөх тал нутагт буусан A-JET EC145", en: "The A-JET EC145 on the steppe under a storm sky" }),
  slot({ key: "home-dest-lake", image: "/img/ajet/ec145-alpine-lake.webp", mn: "Нуурын эрэгт буусан A-JET EC145", en: "The A-JET EC145 landed on a lakeshore" }),
  slot({ key: "home-dest-scenic", image: "/img/ajet/ec145-rooftop-clouds.webp", mn: "Улаанбаатарын дээврийн буух талбай дахь A-JET EC145", en: "The A-JET EC145 on a rooftop helipad in Ulaanbaatar" }),
  slot({ key: "home-dest-resort", image: "/img/ajet/butele-winter-ec145.webp", mn: "Өвлийн амралтын байшингуудын өмнө буусан A-JET EC145", en: "The A-JET EC145 in the snow in front of resort cabins" }),
  slot({ key: "home-dest-hunting", image: "/img/ajet/ec145-river-valley.webp", mn: "Голын хөндийд буусан A-JET EC145", en: "The A-JET EC145 landed in a river valley" }),
  // The six home service cards: the A-JET EC145 in the landscape, all with one colour grade (deeper shadows, warmer highlights),
  // so they read as one shoot. Migration 0077 saves them (25 December 2026).
  slot({ key: "home-service-airport-express", image: "/img/ajet/card-airport-express.webp", mn: "Зогсоол дээрх A-JET EC145", en: "The A-JET EC145 on the apron" }),
  slot({ key: "home-service-air-ambulance", image: "/img/ajet/card-air-ambulance.webp", x: 62, y: 60, mn: "Голын хөндийд буусан A-JET EC145", en: "The A-JET EC145 landed in a river valley" }),
  slot({ key: "home-service-photo-film", image: "/img/ajet/card-photo-film.webp", y: 60, mn: "Нуурын эрэгт буусан A-JET EC145", en: "The A-JET EC145 landed on a lakeshore" }),
  slot({ key: "home-service-scenic-tour", image: "/img/ajet/card-scenic-tour.webp", y: 60, mn: "Улаанбаатарын дээврийн буух талбай дахь A-JET EC145", en: "The A-JET EC145 on a rooftop helipad in Ulaanbaatar" }),
  slot({ key: "home-service-special-events", image: "/img/ajet/card-special-events.webp", x: 45, y: 60, mn: "Шуурганы өмнөх тал нутагт буусан A-JET EC145", en: "The A-JET EC145 on the steppe under a storm sky" }),
  slot({ key: "home-service-resort-transfers", image: "/img/ajet/card-resort-transfers.webp", x: 60, y: 60, mn: "Өвлийн амралтын байшингуудын өмнө буусан A-JET EC145", en: "The A-JET EC145 in the snow in front of resort cabins" }),
  slot({ key: "home-pad-1", image: "/img/ajet/ec145-ub-helipad.webp", mn: "Буух талбай", en: "Helipad" }),
  slot({ key: "home-pad-2", image: "/img/ajet/ec145-ub-helipad-pilot.webp", mn: "Буух талбай", en: "Helipad" }),
  slot({ key: "home-pad-3", image: "/img/ajet/ec145-rooftop-sun.webp", mn: "Буух талбай", en: "Helipad" }),
  slot({ key: "home-pad-4", image: "/img/ajet/ec145-forest-pad.webp", mn: "Буух талбай", en: "Helipad" }),

  // Other pages (express-hero went with the old /airport-express page in December 2026)
  // careers-intro, work-partners and work-investors went when the Work With Us page dropped its photos (22 December 2026).
  // About us (December 2026): the photo in "Why A-JET"; the top photo is the "corporate" slot. about-story went when the company text
  // moved off its photo (22 December 2026).
  slot({ key: "about-why", image: "/img/ajet/ec145-steppe-storm.webp", mn: "Нар жаргах үеэр тал нутагт буусан A-JET EC145", en: "The A-JET EC145 on the steppe at sunset" }),
  // The closing band ("Tell us where you'd like to go.") of About, Safety, Services and the blog posts (December 2026).
  slot({ key: "cta-band", image: "/img/ajet/ec145-river-valley.webp", y: 10, mn: "Голын хөндийд буусан A-JET EC145", en: "The A-JET EC145 in a river valley" }),
  slot({ key: "quote-side", image: "/img/ajet/ec145-cabin.webp", mn: "A-JET EC145-ийн бүхээг", en: "Inside the A-JET EC145" }),
  slot({ key: "lounge-1", image: "/img/brand/lounge-concept.webp", mn: "Лоунжийн санаа", en: "Lounge concept" }),
  // The Lounge pop-up's other pictures: the A-JET items from the client's design files (23 December 2026).
  // Its catering picture is the client's photograph of juice poured into an A-JET can (25 December 2026).
  slot({ key: "lounge-2", image: "/img/ajet/lounge-catering-can.webp", y: 60, mn: "A-JET-ийн лаазанд жүүс хийж буй гар", en: "Juice poured into an A-JET can" }),
  slot({ key: "lounge-3", image: "/img/ajet/lounge-blanket.webp", mn: "A-JET-ийн хөнжил", en: "A-JET blanket" }),
  slot({ key: "lounge-4", image: "/img/ajet/lounge-blanket-roll.webp", mn: "Арьсан бүстэй, ороосон A-JET хөнжил", en: "The A-JET blanket rolled with a leather strap" }),
  // The notebook was taken out and The Apollo's meal box added after the juice (client, 25 December 2026).
  slot({ key: "lounge-8", image: "/img/ajet/addon-catering-apollo.webp", y: 74, mn: "The Apollo-ийн хоолны сав, кофе", en: "A meal box and coffee from The Apollo" }),
  slot({ key: "lounge-6", image: "/img/ajet/lounge-sugar.webp", mn: "A-JET-ийн элсэн чихэр", en: "A-JET sugar stick" }),
  slot({ key: "lounge-7", image: "/img/ajet/lounge-wipes.webp", mn: "A-JET-ийн нойтон салфетка", en: "A-JET wet wipe" }),
  // Fleet gallery: real photographs of the company's EC145 (JU5598), shown on the Fleet page and under the home Fleet section.
  slot({ key: "fleet-gallery-1", image: "/img/ajet/ec145-rooftop-clouds.webp", mn: "EC145 · Хотын дээврийн буух талбай", en: "EC145 · City rooftop helipad" }),
  slot({ key: "fleet-gallery-2", image: "/img/ajet/ec145-cabin.webp", mn: "Бүхээг · Бодит зураг", en: "The cabin · Actual aircraft" }),
  slot({ key: "fleet-gallery-3", image: "/img/ajet/ec145-reindeer-camp.webp", mn: "EC145 · Цаа бугын малчдын хуаранд", en: "EC145 · At a reindeer herders' camp" }),
  slot({ key: "fleet-gallery-4", image: "/img/ajet/ec145-lakeshore-rocks.webp", mn: "EC145 · Нуурын эрэгт", en: "EC145 · On a lakeshore" }),
  slot({ key: "fleet-gallery-5", image: "/img/ajet/ec145-snow-expedition.webp", mn: "EC145 · Өвлийн экспедиц", en: "EC145 · A winter expedition" }),
  slot({ key: "fleet-gallery-6", image: "/img/ajet/ec145-forest-pad.webp", mn: "EC145 · Ойн дундах буух талбай", en: "EC145 · A helipad among the forest" }),
  slot({ key: "fleet-gallery-7", image: "/img/ajet/ec145-rooftop-snow.webp", mn: "EC145 · Цастай өдөр дээврийн талбайд", en: "EC145 · A rooftop helipad on a snowy day" }),
  slot({ key: "fleet-gallery-8", image: "/img/ajet/ec145-hangar.webp", mn: "EC145 · Ангарын өмнө", en: "EC145 · Outside the hangar" }),
  slot({ key: "fleet-gallery-9", image: "/img/ajet/ec145-steppe-storm.webp", mn: "EC145 · Тал нутагт", en: "EC145 · On the steppe" }),

  // Request form: the cards for choosing a service or a bonus add-on
  slot({ key: "choice-charter", image: "/img/ajet/ec145-rooftop.webp", mn: "Захиалгат нислэг", en: "Helicopter charter" }),
  // The catering, photography and mobile kitchen cards show the client's own photographs (25 December 2026).
  slot({ key: "choice-catering", image: "/img/ajet/addon-catering-apollo.webp", y: 62, mn: "The Apollo-ийн хоолны сав, кофе", en: "A meal box and coffee from The Apollo" }),
  slot({ key: "choice-photography", image: "/img/ajet/addon-photography-ec145.webp", y: 45, mn: "Цэнхэр тэнгэрт нисэж буй A-JET EC145", en: "The A-JET EC145 in a blue sky" }),
  slot({ key: "choice-vehicle", image: "/img/design/vehicle.webp", mn: "Машин түрээс", en: "Vehicle rental" }),
  slot({ key: "choice-transfers", image: "/img/ajet/sprinter-helipad.webp", mn: "Хувийн тээвэр", en: "Private transfer" }),
  slot({ key: "choice-camper", image: "/img/ajet/addon-kitchen-apollo.webp", y: 58, mn: "The Apollo-ийн круассан, A-JET лааз", en: "A croissant from The Apollo with an A-JET can" }),
];

/** Plain names for the editor (which photo is this?), keyed by slot key. Slots not listed show their key. */
export const photoLabels: Record<string, { mn: string; en: string }> = {
  corporate: { mn: "Бидний тухай: зураг", en: "About: photo" },
  "home-fleet-1": { mn: "Нүүр, нисэх парк: зураг 1", en: "Home, fleet: photo 1" },
  "home-fleet-2": { mn: "Нүүр, нисэх парк: зураг 2", en: "Home, fleet: photo 2" },
  "home-fleet-4": { mn: "Нүүр, нисэх парк: зураг 4", en: "Home, fleet: photo 4" },
  "home-fleet-5": { mn: "Нүүр, нисэх парк: зураг 5", en: "Home, fleet: photo 5" },
  "home-dest-lake": { mn: "Нүүр, чиглэл: Хагийн Хар нуур", en: "Home, destinations: Khagiin Khar Lake" },
  "home-dest-scenic": { mn: "Нүүр, чиглэл: Улаанбаатарыг дээрээс", en: "Home, destinations: scenic tour" },
  "home-dest-resort": { mn: "Нүүр, чиглэл: амралтын газар", en: "Home, destinations: resorts" },
  "home-dest-hunting": { mn: "Нүүр, чиглэл: ан агнуур", en: "Home, destinations: hunting" },
  "home-service-airport-express": { mn: "Нүүр, үйлчилгээ: нисэх буудал", en: "Home, services: airport express" },
  "home-service-air-ambulance": { mn: "Нүүр, үйлчилгээ: эмнэлгийн тээвэр", en: "Home, services: air ambulance" },
  "home-service-photo-film": { mn: "Нүүр, үйлчилгээ: зураг авалт", en: "Home, services: photo and film" },
  "home-service-scenic-tour": { mn: "Нүүр, үйлчилгээ: Улаанбаатарыг дээрээс", en: "Home, services: scenic tour" },
  "home-service-special-events": { mn: "Нүүр, үйлчилгээ: онцгой мөчүүд", en: "Home, services: special events" },
  "home-service-resort-transfers": { mn: "Нүүр, үйлчилгээ: амралтын газар", en: "Home, services: resort transfers" },
  "home-pad-1": { mn: "Нүүр, буух талбай: зураг 1", en: "Home, helipads: photo 1" },
  "home-pad-2": { mn: "Нүүр, буух талбай: зураг 2", en: "Home, helipads: photo 2" },
  "home-pad-3": { mn: "Нүүр, буух талбай: зураг 3", en: "Home, helipads: photo 3" },
  "home-pad-4": { mn: "Нүүр, буух талбай: зураг 4", en: "Home, helipads: photo 4" },
  "home-hero": { mn: "Нүүр: дээд зураг", en: "Home: top photo" },
  "about-why": { mn: "Бидний тухай: «Яагаад A-JET гэж?» зураг", en: "About us: \"Why A-JET\" photo" },
  "cta-band": { mn: "Хуудасны төгсгөл: «Хаашаа нисэхийг…» зураг", en: "Page end: \"Tell us where…\" photo" },
  "quote-side": { mn: "Хүсэлт: хажуугийн зураг", en: "Request form: side photo" },
  "lounge-1": { mn: "Лоунж: 1-р зураг", en: "Lounge: photo 1" },
  "lounge-2": { mn: "Лоунж: 2-р зураг", en: "Lounge: photo 2" },
  "lounge-3": { mn: "Лоунж: 3-р зураг", en: "Lounge: photo 3" },
  "lounge-4": { mn: "Лоунж: 4-р зураг", en: "Lounge: photo 4" },
  "lounge-6": { mn: "Лоунж: 6-р зураг", en: "Lounge: photo 6" },
  "lounge-7": { mn: "Лоунж: 7-р зураг", en: "Lounge: photo 7" },
  "lounge-8": { mn: "Лоунж: хоолны сав", en: "Lounge: meal box" },
  "fleet-gallery-1": { mn: "Нисэх парк: галерей 1", en: "Fleet: gallery photo 1" },
  "fleet-gallery-2": { mn: "Нисэх парк: галерей 2", en: "Fleet: gallery photo 2" },
  "fleet-gallery-3": { mn: "Нисэх парк: галерей 3", en: "Fleet: gallery photo 3" },
  "fleet-gallery-4": { mn: "Нисэх парк: галерей 4", en: "Fleet: gallery photo 4" },
  "fleet-gallery-5": { mn: "Нисэх парк: галерей 5", en: "Fleet: gallery photo 5" },
  "fleet-gallery-6": { mn: "Нисэх парк: галерей 6", en: "Fleet: gallery photo 6" },
  "fleet-gallery-7": { mn: "Нисэх парк: галерей 7", en: "Fleet: gallery photo 7" },
  "fleet-gallery-8": { mn: "Нисэх парк: галерей 8", en: "Fleet: gallery photo 8" },
  "fleet-gallery-9": { mn: "Нисэх парк: галерей 9", en: "Fleet: gallery photo 9" },
  "choice-charter": { mn: "Хүсэлтийн карт: захиалгат нислэг", en: "Request card: charter" },
  "choice-catering": { mn: "Хүсэлтийн карт, нэмэлт үйлчилгээ: кейтеринг", en: "Request card and booking extra: catering" },
  "choice-photography": { mn: "Хүсэлтийн карт, нэмэлт үйлчилгээ: зураг авалт", en: "Request card and booking extra: photography" },
  "choice-vehicle": { mn: "Хүсэлтийн карт: машин түрээс", en: "Request card: vehicle rental" },
  "choice-transfers": { mn: "Хүсэлтийн карт, нэмэлт үйлчилгээ: хувийн тээвэр", en: "Request card and booking extra: private transfer" },
  "choice-camper": { mn: "Хүсэлтийн карт, нэмэлт үйлчилгээ: явуулын кампер", en: "Request card and booking extra: mobile camper" },
};

/** A key an editor may save: lowercase letters, digits and hyphens. The server also requires it to be a known slot. */
export const SLOT_KEY_PATTERN = /^[a-z0-9][a-z0-9-]{1,39}$/;
