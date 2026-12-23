// Built-in wording of home page sections and small pages that editors change on the admin Text screen (lib/cms-fields.ts).
// Browser-safe. Pages read the live value as cms.<key>; these are only the defaults.
import { registerUiText } from "@/lib/ui-text-registry";
import { withZh } from "@/lib/zh";

/** The home page's News heading on the admin Text screen (the /blog page was removed on 23 December 2026). */
export const blogCopy = withZh({
  mn: { title: "Мэдээлэл" },
  en: { title: "Blog" },
} as const);

/** The Khagiin Khar Lake card of Popular Flight Destinations (components/home/HomeSections.tsx). */
export const homeLakeCopy = withZh({
  mn: {
    title: "Хагийн Хар нуурын нислэг",
    body: "Хэрхлүүр, Минж голын орчмыг дайран, уулсын дундах Хагийн Хар нуурын эрэгт газардана.",
  },
  en: {
    title: "Khagiin Khar Lake Charter",
    body: "Over the Yestiin hot springs and the Minj River area, landing beside Khagiin Khar Lake among the mountains.",
  },
} as const);

/** Fleet labels (the Text screen fields fleet*Label default to these). */
export const fleetCopy = withZh({
  mn: {
    engines: "Хөдөлгүүр", seats: "Зорчигчийн суудал", fleet: "нисдэг тэрэг",
    range: "Нислэгийн зай", cruise: "Аяллын хурд", payload: "Ашигт даац",
    label: "EC145 нисдэг тэрэгний гэрэл зургууд", prev: "Өмнөх зураг", next: "Дараах зураг",
  },
  en: {
    engines: "Engines", seats: "Passenger seats", fleet: "Helicopters in the fleet",
    range: "Range", cruise: "Cruise speed", payload: "Payload",
    label: "Photographs of the EC145", prev: "Previous photograph", next: "Next photograph",
  },
} as const);

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("blog", blogCopy);
registerUiText("homeLake", homeLakeCopy);
registerUiText("fleet", fleetCopy);
