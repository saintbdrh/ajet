import type { Locale } from "@/lib/i18n";
import { registerUiText } from "@/lib/ui-text-registry";
import { pageText } from "@/lib/text/page-text";
import { withZh } from "@/lib/zh";

export type LakeRoute = "tuul" | "city";
/** Published package price (the only public price on the site): total for a party of 8. */
export const lakeTourPrice = { total: 10500, perPerson: 1312.5, party: 8, currency: "USD" } as const;
export const lakeTour = withZh({
  mn: {
    title: "Хагийн Хар нуурын нисдэг тэрэгний аялал",
    origin: "ZMUB (Улаанбаатар)", lake: "Хагийн Хар нуур",
    tuul: "Туул голын орчим", city: "Улаанбаатар хотын төв",
    springs: "Естийн рашаан", kherkhluur: "Хэрхлүүр", minj: "Минж голын орчим",
    notice: "Аялал эхлэхээс 2–3 хоногийн өмнө захиалгаа баталгаажуулна уу.",
  },
  en: {
    title: "Khagiin Khar Lake helicopter tour",
    origin: "ZMUB (Ulaanbaatar)", lake: "Khagiin Khar Lake",
    tuul: "Tuul River area", city: "Central Ulaanbaatar",
    springs: "Yestiin hot springs", kherkhluur: "Kherkhluur", minj: "Minj River area",
    notice: "Please confirm your booking 2–3 days before the tour begins.",
  },
} as const);

export function lakeStops(locale: Locale, route: LakeRoute) {
  const tour = lakeTour[locale];
  return [tour.origin, tour[route], tour.springs, tour.kherkhluur, tour.minj, tour.lake, tour[route], "ZMUB"];
}

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("lakeTour", lakeTour);
