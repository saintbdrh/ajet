// Built-in wording of home page sections and small pages that editors change on the admin Text screen (lib/cms-fields.ts).
// Browser-safe. Pages read the live value as cms.<key>; these are only the defaults.
import { registerUiText } from "@/lib/ui-text-registry";

/** The /blog page (its kicker, title and intro on the admin Text screen). */
export const blogCopy = {
  mn: { title: "Мэдээлэл", all: "Бүх нийтлэл", intro: "A-Jet-ийн нислэг, аялал, шинэ үйлчилгээний мэдээ." },
  en: { title: "Blog", all: "All posts", intro: "News about A-Jet's flights, journeys and new services." },
} as const;

/** The Khagiin Khar Lake card of Popular Flight Destinations (components/home/HomeSections.tsx). */
export const homeLakeCopy = {
  mn: {
    title: "Хагийн Хар нуурын нислэг",
    body: "Улаанбаатараас хөөрч, Естийн рашаан, Минж голын орчмыг дайран уулсын дундах Хагийн Хар нуурын эрэгт газардана.",
  },
  en: {
    title: "Khagiin Khar Lake Charter",
    body: "Lift off from Ulaanbaatar, pass the Yestiin hot springs and the Minj River area, and land beside Khagiin Khar, a lake among the mountains.",
  },
} as const;

/** Fleet labels (the Text screen fields fleet*Label default to these). */
export const fleetCopy = {
  mn: {
    engines: "Хөдөлгүүр", seats: "Зорчигчийн суудал", fleet: "Нисдэг тэрэг паркт",
    range: "Нислэгийн зай", cruise: "Аялах хурд", payload: "Ачааны даац",
    label: "EC145 нисдэг тэрэгний зургууд", prev: "Өмнөх зураг", next: "Дараах зураг",
  },
  en: {
    engines: "Engines", seats: "Passenger seats", fleet: "Helicopters in the fleet",
    range: "Range", cruise: "Cruise speed", payload: "Payload",
    label: "Photographs of the EC145", prev: "Previous photograph", next: "Next photograph",
  },
} as const;

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("blog", blogCopy);
registerUiText("homeLake", homeLakeCopy);
registerUiText("fleet", fleetCopy);
