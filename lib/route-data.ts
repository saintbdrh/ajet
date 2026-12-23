// Tours and their stops (browser-safe, no database imports). The data comes from the `routes` and `route_stops` tables
// (admin: Routes), with the published Khagiin Khar tour as the built-in fallback when there is no database.
import type { Locale } from "@/lib/i18n";
import { minorToMajor } from "@/lib/money";
import { loc } from "@/lib/zh";

export type TourStop = { position: number; variant: string | null; mn: string; en: string };
export type TourData = {
  id: string;
  /** The package price in minor units (total for `party` people), or null when the tour has no published price. */
  priceMinor: number | null; currency: string | null; party: number | null;
  stops: TourStop[];
};

/** The Khagiin Khar Lake tour as published before routes became editable (migration 0015's seed, plus Kherkhluur from migration 0063). */
export const defaultLakeTour: TourData = {
  id: "khagiin-khar", priceMinor: 1050000, currency: "USD", party: 8,
  stops: [
    { position: 1, variant: null, mn: "ZMUB (Улаанбаатар)", en: "ZMUB (Ulaanbaatar)" },
    { position: 2, variant: "tuul", mn: "Туул голын орчим", en: "Tuul River area" },
    { position: 2, variant: "city", mn: "Улаанбаатар хотын төв", en: "Central Ulaanbaatar" },
    { position: 3, variant: null, mn: "Естийн рашаан", en: "Yestiin hot springs" },
    { position: 4, variant: null, mn: "Хэрхлүүр", en: "Kherkhluur" },
    { position: 5, variant: null, mn: "Минж голын орчим", en: "Minj River area" },
    { position: 6, variant: null, mn: "Хагийн Хар нуур", en: "Khagiin Khar Lake" },
    { position: 7, variant: "tuul", mn: "Туул голын орчим", en: "Tuul River area" },
    { position: 7, variant: "city", mn: "Улаанбаатар хотын төв", en: "Central Ulaanbaatar" },
    { position: 8, variant: null, mn: "ZMUB", en: "ZMUB" },
  ],
};

/** The versions of a tour that depend on the starting choice (for the lake tour: "tuul" and "city"), in order. */
export function tourVariants(tour: TourData): string[] {
  return [...new Set(tour.stops.filter((stop) => stop.variant).map((stop) => stop.variant as string))];
}

/** The name of a version, taken from its first stop (for example "Tuul River area"). */
export function tourVariantName(tour: TourData, locale: Locale, variant: string): string {
  return loc(tour.stops.find((stop) => stop.variant === variant), locale) ?? variant;
}

/** The stop names in order for one version: stops with no variant, plus the ones for this variant. */
export function tourStops(tour: TourData, locale: Locale, variant: string | null): string[] {
  return tour.stops
    .filter((stop) => stop.variant === null || stop.variant === variant)
    .sort((a, b) => a.position - b.position)
    .map((stop) => loc(stop, locale));
}

/**
 * The turning point of a tour: the stop before the first place the tour comes back to (for the lake tour that is the lake,
 * because the Tuul River area or the city centre is passed again on the way back). Without a repeated place, the last stop
 * before the end.
 */
export function tourDestination(names: string[]): string {
  const repeat = names.findIndex((name, index) => index > 0 && names.indexOf(name) < index);
  if (repeat > 0) return names[repeat - 1];
  return names.length > 1 ? names[names.length - 2] : names[0] ?? "";
}

/** The published package price as numbers, or null when there is none. */
export function tourPrice(tour: TourData): { total: number; perPerson: number; party: number; currency: string } | null {
  if (!tour.priceMinor || !tour.currency || !tour.party) return null;
  const total = minorToMajor(tour.priceMinor, tour.currency);
  return { total, perPerson: total / tour.party, party: tour.party, currency: tour.currency };
}

/** "10,500 USD · 8 people", or "" when the tour has no published price. */
export function tourPriceLabel(tour: TourData, locale: Locale): string {
  const price = tourPrice(tour);
  return price ? `${price.total.toLocaleString("en-US")} ${price.currency} · ${price.party} ${locale === "mn" ? "хүн" : locale === "zh" ? "人" : "people"}` : "";
}

/** What the request form is prefilled with when someone books the tour: from, to, a return flight, and the stops as notes. */
export function tourEnquiry(tour: TourData, locale: Locale, title: string, variant: unknown) {
  const variants = tourVariants(tour);
  const chosen = typeof variant === "string" && variants.includes(variant) ? variant : null;
  if (variants.length > 0 && !chosen) return undefined;
  const names = tourStops(tour, locale, chosen);
  if (names.length === 0) return undefined;
  return { from: names[0], to: tourDestination(names), roundTrip: true, notes: `${title}\n${names.join(" → ")}` };
}

/** A readable id from a name: lowercase letters, digits and hyphens, at most 36 characters. */
export function slugify(text: string, fallback = "item"): string {
  const slugged = text.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 36).replace(/-+$/g, "");
  return slugged.length >= 2 ? slugged : fallback;
}
