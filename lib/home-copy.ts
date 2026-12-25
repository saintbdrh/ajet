// Built-in wording of the December 2026 design (the eight SVG frames "Home", "Services", "Plan Your Journey", "Blog", "About us").
// Wording an editor changes on the admin Text screen comes from getSiteText (cms.*); these are the words around it.
import type { Locale, TextLocale } from "@/lib/i18n";
import { registerUiText } from "@/lib/ui-text-registry";
import { withZh } from "@/lib/zh";

export const homeCopy = withZh({
  mn: {
    aircraftIntro: "Олон зориулалттай, хоёр хөдөлгүүрт нисдэг тэргээр хувийн нислэг хийж, тав тухтай аялах боломжтой.",
    aircraftBook: "Энэ нисдэг тэргийг захиалах", aircraftLabel: "Нисдэг тэрэг", prev: "Өмнөх", next: "Дараах",
    passengers: "зорчигч", engines: "Хос турбинтай",
    specSeats: "8 зорчигч", specCruise: "240 км/ц", specRange: "600 км",
    destinationsTitle: "Түгээмэл чиглэлүүд", discover: "Дэлгэрэнгүй үзэх",
    destinationLabel: "Очих газар", loungeLink: "Лоунжтой танилцах",
    servicesIntro: "Ажил хэрэг, аялал, эмнэлгийн тээвэр. Нислэг бүрийг таны хэрэгцээнд нийцүүлнэ.",
    directions: "Чиглэл харах",
    combinedCapacity: "зорчигч · багтаамж", helicopterCount: "Airbus EC145 нисдэг тэрэг", enginesPerHelicopter: "хөдөлгүүр / нисдэг тэрэг",
    aircraftPostTitle: "Airbus EC145 нисдэг тэрэг", aircraftPhotoAlt: "Манай EC145 нисдэг тэрэг",
    // The big title of the home page's aircraft band, the word the client chose in both languages (23 December 2026).
    fleetName: "Fleet",
    transferVanAlt: "A-JET-ийн тэмдэгтэй хар Mercedes-Benz Sprinter",
  },
  en: {
    aircraftIntro: "Discover the freedom of private helicopter travel, with a twin-engine aircraft designed for a range of missions.",
    aircraftBook: "Book this aircraft", aircraftLabel: "Aircraft", prev: "Previous", next: "Next",
    passengers: "passengers", engines: "Twin turbine",
    specSeats: "8 passengers", specCruise: "240 km/h", specRange: "600 km",
    destinationsTitle: "Popular destinations", discover: "Discover more",
    destinationLabel: "Destination", loungeLink: "Discover the lounge",
    servicesIntro: "Business, leisure and medical flights, each arranged around your needs.",
    directions: "Directions",
    combinedCapacity: "passengers · capacity", helicopterCount: "Airbus EC145 helicopters", enginesPerHelicopter: "engines per helicopter",
    aircraftPostTitle: "The Airbus EC145", aircraftPhotoAlt: "Our Airbus EC145 helicopter",
    fleetName: "Fleet",
    transferVanAlt: "The black Mercedes-Benz Sprinter in A-JET livery",
  },
} satisfies Record<TextLocale, Record<string, string>>);

/** The journey planner page (/estimate): the line under its title. */
export const planCopy = withZh({
  mn: { intro: "Очих газраа сонгож, үнийн санал авна уу." },
  en: { intro: "Choose your destination and request a quote." },
} satisfies Record<TextLocale, Record<string, string>>);

/** The home page's News and Partners panels and their pop-ups. */
export const blogPageCopy = withZh({
  mn: { discover: "Дэлгэрэнгүй", empty: "Одоогоор нийтлэл байхгүй. Удахгүй нэмэгдэнэ.", close: "Хаах" },
  en: { discover: "Discover more", empty: "No posts yet. They are coming soon.", close: "Close" },
} satisfies Record<TextLocale, Record<string, string>>);

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("home", homeCopy);
registerUiText("plan", planCopy);
registerUiText("blogPage", blogPageCopy);
