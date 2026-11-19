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
  slot({ key: "home-hero", image: "/img/design/hero-city.webp", mn: "A-JET нисдэг тэрэг хотын дээгүүр", en: "An A-JET helicopter above the city" }),
  slot({ key: "home-aircraft", image: "/img/design/aircraft-mountains.webp", mn: "Уулсын дээгүүрх нисдэг тэрэг", en: "A helicopter above the mountains" }),
  slot({ key: "home-why-1", image: "/img/design/aircraft-mountains.webp", x: 92, mn: "Уулсын дээгүүрх нисдэг тэрэг", en: "A helicopter above the mountains" }),
  slot({ key: "home-why-2", image: "/img/design/aircraft-mountains.webp", mn: "Уулсын дээгүүрх нисдэг тэрэг", en: "A helicopter above the mountains" }),
  slot({ key: "home-why-3", image: "/img/design/aircraft-mountains.webp", x: 8, mn: "Уулсын дээгүүрх нисдэг тэрэг", en: "A helicopter above the mountains" }),
  slot({ key: "home-cabin", image: "/img/design/cabin-seats.webp", mn: "A-JET нисдэг тэрэгний бүхээгийн суудал", en: "A-JET cabin seating" }),
  slot({ key: "home-journey-1", image: "/img/design/vehicle.webp", mn: "A-JET-ийн машин замд", en: "An A-JET vehicle on the road" }),
  slot({ key: "home-journey-2", image: "/img/design/cockpit-window.webp", mn: "Нисдэг тэрэгний цонхоор харагдах байдал", en: "The view through the helicopter window" }),
  slot({ key: "home-journey-3", image: "/img/places/terelj-rocks.webp", mn: "Тэрэлжийн хад чулуу", en: "Rock formations in Terelj" }),
  slot({ key: "home-signature-1", image: "/img/places/terelj-rocks.webp", mn: "Тэрэлжийн хад чулуу", en: "Rock formations in Terelj" }),
  slot({ key: "home-signature-2", image: "/img/design/cabin-seats.webp", mn: "A-JET нисдэг тэрэгний бүхээг", en: "Inside the A-JET cabin" }),
  slot({ key: "home-plan", image: "/img/design/aerial-sea.webp", mn: "Нисдэг тэрэгнээс харагдах агаарын зураг", en: "An aerial view from the helicopter" }),

  // The three main services (home, Services page and each service page)
  slot({ key: "service-charter", image: "/img/ajet/ec145-rooftop.webp", y: 52, mn: "Дээврийн талбайд зогссон A-JET EC145", en: "A-JET EC145 on a rooftop helipad" }),
  slot({ key: "service-catering", image: "/img/ajet/ec145-cabin.webp", mn: "A-JET EC145-ийн зорчигчийн бүхээг", en: "The passenger cabin of the A-JET EC145" }),
  slot({ key: "service-photography", image: "/img/places/orkhon-valley.webp", mn: "Орхоны хөндийн гол", en: "The Orkhon River winding through its valley" }),
  slot({ key: "service-transfers", image: "/img/brand/window-view.webp", mn: "Агаарын хөлгийн цонхоор харагдах тэнгэр", en: "The sky through an aircraft window" }),

  // Other pages
  slot({ key: "careers-intro", image: "/img/ajet/ec145-rooftop.webp", mn: "Дээврийн талбайд зогссон A-JET EC145", en: "The A-JET EC145 on a rooftop helipad" }),
  slot({ key: "express-hero", image: "/img/brand/window-view.webp", mn: "Агаарын хөлгийн цонхоор харагдах тэнгэр", en: "The sky through an aircraft window" }),
  slot({ key: "quote-side", image: "/img/ajet/ec145-cabin.webp", mn: "A-JET EC145-ийн бүхээг", en: "Inside the A-JET EC145" }),
  slot({ key: "lounge-1", image: "/img/brand/lounge-concept.webp", mn: "Лаунжийн санаа", en: "Lounge concept" }),
  slot({ key: "lounge-2", image: "/img/brand/cabin-concept.webp", mn: "Бүхээгийн санаа", en: "Cabin concept" }),
  slot({ key: "lounge-3", image: "/img/brand/comfort-concept.webp", mn: "Тав тухын санаа", en: "Comfort concept" }),
  slot({ key: "fleet-gallery-1", image: "/img/ajet/ec145-rooftop.webp", mn: "EC145 · Бодит зураг", en: "EC145 · On location" }),
  slot({ key: "fleet-gallery-2", image: "/img/ajet/ec145-cabin.webp", mn: "Бүхээг · Бодит зураг", en: "The cabin · Actual aircraft" }),

  // Request form: the cards for choosing a service or a bonus add-on
  slot({ key: "choice-charter", image: "/img/ajet/ec145-rooftop.webp", mn: "Захиалгат нислэг", en: "Helicopter charter" }),
  slot({ key: "choice-catering", image: "/img/ajet/ec145-cabin.webp", mn: "Sparrow хоолны үйлчилгээ", en: "Sparrow catering" }),
  slot({ key: "choice-photography", image: "/img/places/orkhon-valley.webp", mn: "Гэрэл зураг, видео бичлэг", en: "Photography and video" }),
  slot({ key: "choice-vehicle", image: "/img/design/vehicle.webp", mn: "Машин түрээс", en: "Vehicle rental" }),
  slot({ key: "choice-transfers", image: "/img/places/airport.webp", mn: "Угтах, үдэх тээвэр", en: "Arrival and departure transfers" }),
];

/** Plain names for the editor (which photo is this?), keyed by slot key. Slots not listed show their key. */
export const photoLabels: Record<string, { mn: string; en: string }> = {
  hero: { mn: "Нислэгийн аялал: нээлт", en: "Flight journey: opening scene" },
  membership: { mn: "Гишүүнчлэл", en: "Membership" },
  corporate: { mn: "Бидний тухай: зураг", en: "About: photo" },
  "journey-01": { mn: "Нислэгийн аялал: 1", en: "Flight journey: scene 1" },
  "journey-02": { mn: "Нислэгийн аялал: 2", en: "Flight journey: scene 2" },
  "journey-03": { mn: "Нислэгийн аялал: 3", en: "Flight journey: scene 3" },
  "journey-04": { mn: "Нислэгийн аялал: 4", en: "Flight journey: scene 4" },
  "journey-05": { mn: "Нислэгийн аялал: 5", en: "Flight journey: scene 5" },
  "journey-06": { mn: "Нислэгийн аялал: 6", en: "Flight journey: scene 6" },
  "journey-07": { mn: "Нислэгийн аялал: 7", en: "Flight journey: scene 7" },
  "home-hero": { mn: "Нүүр: дээд зураг", en: "Home: top photo" },
  "home-aircraft": { mn: "Нүүр: нисдэг тэрэгний хэсгийн дэвсгэр", en: "Home: aircraft section background" },
  "home-why-1": { mn: "Нүүр: Яагаад бид, 1-р карт", en: "Home: why choose us, card 1" },
  "home-why-2": { mn: "Нүүр: Яагаад бид, 2-р карт", en: "Home: why choose us, card 2" },
  "home-why-3": { mn: "Нүүр: Яагаад бид, 3-р карт", en: "Home: why choose us, card 3" },
  "home-cabin": { mn: "Нүүр: бүхээгийн зураг", en: "Home: cabin photo" },
  "home-journey-1": { mn: "Нүүр: аяллын 1-р карт", en: "Home: journey card 1" },
  "home-journey-2": { mn: "Нүүр: аяллын 2-р карт", en: "Home: journey card 2" },
  "home-journey-3": { mn: "Нүүр: аяллын 3-р карт", en: "Home: journey card 3" },
  "home-signature-1": { mn: "Нүүр: онцгой аялал, 1", en: "Home: signature journey 1" },
  "home-signature-2": { mn: "Нүүр: онцгой аялал, 2", en: "Home: signature journey 2" },
  "home-plan": { mn: "Нүүр: чиглэл төлөвлөх хэсгийн зураг", en: "Home: plan-anywhere photo" },
  "service-charter": { mn: "Үйлчилгээ: захиалгат нислэг", en: "Service: helicopter charter" },
  "service-catering": { mn: "Үйлчилгээ: хоолны үйлчилгээ", en: "Service: catering" },
  "service-photography": { mn: "Үйлчилгээ: гэрэл зураг, видео", en: "Service: photography and video" },
  "service-transfers": { mn: "Үйлчилгээ: угтах, үдэх тээвэр", en: "Service: transfers" },
  "careers-intro": { mn: "Ажлын байр: зураг", en: "Careers: photo" },
  "express-hero": { mn: "Нисэх буудлын шуурхай нислэг: зураг", en: "Airport express: photo" },
  "quote-side": { mn: "Хүсэлт: хажуугийн зураг", en: "Request form: side photo" },
  "lounge-1": { mn: "Лаунж: 1-р зураг", en: "Lounge: photo 1" },
  "lounge-2": { mn: "Лаунж: 2-р зураг", en: "Lounge: photo 2" },
  "lounge-3": { mn: "Лаунж: 3-р зураг", en: "Lounge: photo 3" },
  "fleet-gallery-1": { mn: "Нисэх парк: галерей 1", en: "Fleet: gallery photo 1" },
  "fleet-gallery-2": { mn: "Нисэх парк: галерей 2", en: "Fleet: gallery photo 2" },
  "choice-charter": { mn: "Хүсэлтийн карт: захиалгат нислэг", en: "Request card: charter" },
  "choice-catering": { mn: "Хүсэлтийн карт: хоолны үйлчилгээ", en: "Request card: catering" },
  "choice-photography": { mn: "Хүсэлтийн карт: гэрэл зураг", en: "Request card: photography" },
  "choice-vehicle": { mn: "Хүсэлтийн карт: машин түрээс", en: "Request card: vehicle rental" },
  "choice-transfers": { mn: "Хүсэлтийн карт: угтах, үдэх тээвэр", en: "Request card: transfers" },
};

/** A key an editor may save: lowercase letters, digits and hyphens. The server also requires it to be a known slot. */
export const SLOT_KEY_PATTERN = /^[a-z0-9][a-z0-9-]{1,39}$/;
