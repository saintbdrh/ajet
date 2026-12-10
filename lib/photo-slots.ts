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

type Seed = { key: string; image: string; x?: number; y?: number; mn: string; en: string };

const slot = ({ key, image, x = 50, y = 50, mn, en }: Seed): MediaSlot => ({
  key, imageKey: image, posterKey: null, focalX: x, focalY: y, alt: { mn, en }, creditText: "", creditUrl: "",
});

export const siteSlotDefaults: MediaSlot[] = [
  // Home page
  // (The slots of the removed home sections, home-aircraft, home-why-*, home-cabin, home-journey-*, home-signature-* and home-plan,
  // went with them in December 2026.)
  slot({ key: "home-hero", image: "/img/ajet/ec145-in-flight.webp", mn: "Цэлмэг тэнгэрт нисэж буй A-JET EC145", en: "The A-JET EC145 flying in a clear sky" }),

  // Other pages (express-hero went with the old /airport-express page in December 2026)
  slot({ key: "careers-intro", image: "/img/ajet/ec145-ub-helipad.webp", x: 40, mn: "A-JET-ийн ажилтан EC145-ийн дэргэд", en: "A member of the A-JET team beside the EC145" }),
  slot({ key: "quote-side", image: "/img/ajet/ec145-cabin.webp", mn: "A-JET EC145-ийн бүхээг", en: "Inside the A-JET EC145" }),
  slot({ key: "lounge-1", image: "/img/brand/lounge-concept.webp", mn: "Лоунжийн санаа", en: "Lounge concept" }),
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
  slot({ key: "choice-catering", image: "/img/ajet/addon-catering.webp", mn: "Кейтеринг үйлчилгээ", en: "Catering" }),
  slot({ key: "choice-photography", image: "/img/ajet/addon-photography.webp", mn: "Гэрэл зураг, видео бичлэг", en: "Photography and video" }),
  slot({ key: "choice-vehicle", image: "/img/design/vehicle.webp", mn: "Машин түрээс", en: "Vehicle rental" }),
  slot({ key: "choice-transfers", image: "/img/ajet/sprinter-side-left.webp", mn: "Хувийн тээвэр", en: "Private transfer" }),
  slot({ key: "choice-camper", image: "/img/ajet/addon-camper.webp", mn: "Явуулын кампер", en: "Mobile camper" }),
];

/** Plain names for the editor (which photo is this?), keyed by slot key. Slots not listed show their key. */
export const photoLabels: Record<string, { mn: string; en: string }> = {
  corporate: { mn: "Бидний тухай: зураг", en: "About: photo" },
  "home-hero": { mn: "Нүүр: дээд зураг", en: "Home: top photo" },
  "careers-intro": { mn: "Ажлын байр: зураг", en: "Careers: photo" },
  "quote-side": { mn: "Хүсэлт: хажуугийн зураг", en: "Request form: side photo" },
  "lounge-1": { mn: "Лоунж: 1-р зураг", en: "Lounge: photo 1" },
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
