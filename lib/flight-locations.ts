// Departure and destination places for charter requests (browser-safe; the form and /api/quote share these rules).
//
// A place is either one of Mongolia's administrative divisions (lib/mongolia-locations.ts: Ulaanbaatar and its districts, the 21
// aimags and their soums) or a custom place the visitor types in. Choosing a place never means an approved landing site: the team
// confirms every departure and landing. Administrative names are always rebuilt from the codes (lib/mongolia-locations.ts), so a
// request can never store a place name that is not in the list under an administrative code.
import type { Locale } from "@/lib/i18n";
import { mongoliaLocations, type LocationArea } from "@/lib/mongolia-locations";
import { registerUiText } from "@/lib/ui-text-registry";
import { loc, withZh } from "@/lib/zh";

export type FlightLocation = {
  /** A stable id for this entry in the form (not the place): reordering keeps it, so React and the request keep each stop's identity. */
  id: string;
  type: "administrative" | "custom";
  provinceCode?: string;
  provinceName?: string;
  soumCode?: string;
  soumName?: string;
  /** What people read: "Улиастай сум, Завхан", "Завхан аймаг", "Улаанбаатар", or the custom name. */
  locationName: string;
  /** Custom places only: the area they are in, as typed. */
  region?: string;
  /** Custom places only: a description of the landing spot. */
  landing?: string;
  /** Custom places chosen on the map: the point (WGS84). A reference for the team, not an approved landing site. */
  lat?: number;
  lng?: number;
  notes?: string;
};

/** Limits shared by the form and the API. */
export const MAX_STOPS = 8;
export const MAX_PASSENGERS = 16;
/** Each of the two helicopters seats 8. A request of up to 8 people takes one helicopter; 9 to 16 people take both. */
export const SEATS_PER_HELICOPTER = 8;
export const helicoptersNeeded = (passengers: number) => (passengers > SEATS_PER_HELICOPTER ? 2 : 1);

/**
 * Departure times a visitor can ask for: every 30 minutes from 05:00 to 19:00, Ulaanbaatar time. Night hours are not offered; the forms
 * say why (nightNote). In winter it is still dark at the first and last of these times, so the team confirms the hour.
 */
export const DEPARTURE_TIMES: string[] = Array.from({ length: 29 }, (_, index) => {
  const minutes = 5 * 60 + index * 30;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
});
export const isDepartureTime = (value: string) => DEPARTURE_TIMES.includes(value);
export const nightNote = {
  mn: "Хөөрөх цагаа 05:00–19:00 цагийн хооронд сонгоно уу. Нисдэг тэрэг харааны нислэгийн журмаар зөвхөн өдрийн гэрэлд нисдэг. Харанхуйд буух талбай, газрын саад, цаг агаарын нөхцөлийг нүдээр найдвартай ялган харах боломжгүй. Таны сонгосон цагт харанхуй байвал манай баг өөр цаг санал болгоно.",
  en: "Choose a departure time between 05:00 and 19:00. Helicopters fly under visual flight rules, in daylight only: in the dark the landing site, terrain and weather cannot be seen reliably. If it is dark at the time you choose, our team will suggest another.",
} as const;

/** Domestic flights stay inside Mongolia; international ones go to the three countries the operator can fly to. */
export type FlightScope = "domestic" | "international";
export const internationalCountries = [
  { id: "ru", mn: "ОХУ", en: "Russia", hint: { mn: "Хойд хөрш", en: "Northern neighbour" } },
  { id: "cn", mn: "БНХАУ", en: "China", hint: { mn: "Өмнөд хөрш", en: "Southern neighbour" } },
  { id: "kz", mn: "Казахстан", en: "Kazakhstan", hint: { mn: "Баруун зүгт", en: "To the west" } },
] as const;
export type CountryId = (typeof internationalCountries)[number]["id"];

/** An international destination as a place: the country, and the city if the visitor named one. */
export function internationalPlace(id: string, country: CountryId, city: string, locale: Locale): FlightLocation | null {
  const entry = internationalCountries.find((item) => item.id === country);
  if (!entry) return null;
  const town = city.replace(/\s+/g, " ").trim().slice(0, 80);
  return { id, type: "custom", locationName: town ? `${town}, ${loc(entry, locale)}` : loc(entry, locale), region: loc(entry, locale) };
}

/** Resorts and camps people fly to, offered as their own list in the place picker (the team confirms each landing). */
export const resortPlaces = [
  { id: "caravan", mn: "Караван амралтын газар", en: "Caravan Resort" },
  { id: "butele", mn: "Бутэлэ амралт", en: "Butèle Resort" },
  { id: "baatarvan", mn: "Баатарван амралт", en: "Baatarvan Resort" },
  { id: "toilogt", mn: "Тойлогт кемп", en: "Toilogt Camp" },
] as const;

export const areaByCode = new Map(mongoliaLocations.map((area) => [area.code, area]));

const unitWord = withZh({ mn: { aimag: "аймаг", sub: "сум", district: "дүүрэг" }, en: { aimag: "Province", sub: "Soum", district: "District" } } as const);

/** The readable name of an area or one of its soums/districts. */
export function placeName(area: LocationArea, subCode: string | undefined, locale: Locale): string {
  const sub = subCode ? area.subs.find((item) => item.code === subCode) : undefined;
  const words = unitWord[locale];
  const subWord = area.kind === "capital" ? words.district : words.sub;
  // Chinese writes the larger place first and without spaces: 中央省 · 宗莫德苏木 → "中央省宗莫德苏木".
  if (locale === "zh") return `${loc(area, locale)}${area.kind === "capital" ? "" : words.aimag}${sub ? `${loc(sub, locale)}${subWord}` : ""}`;
  if (!sub) return area.kind === "capital" ? loc(area, locale) : `${loc(area, locale)} ${words.aimag}`;
  return `${loc(sub, locale)} ${subWord}, ${loc(area, locale)}`;
}

/** An administrative place from its codes, or null when the codes are not in the list. */
export function administrativePlace(id: string, provinceCode: string, soumCode: string | undefined, locale: Locale): FlightLocation | null {
  const area = areaByCode.get(provinceCode);
  if (!area) return null;
  const sub = soumCode ? area.subs.find((item) => item.code === soumCode) : undefined;
  if (soumCode && !sub) return null;
  return {
    id, type: "administrative", provinceCode: area.code, provinceName: area.mn, soumCode: sub?.code, soumName: sub?.mn,
    locationName: placeName(area, sub?.code, locale),
  };
}

/** What makes two places the same place (for the round-trip return and for "from" equal to "to"). */
export function placeKey(place: FlightLocation): string {
  if (place.type === "administrative") return `a:${place.soumCode ?? place.provinceCode ?? ""}`;
  return `c:${fold(place.locationName)}`;
}

/**
 * Folds spelling for search: lower case, no accents, and the Mongolian letters people often type without their marks
 * (ө→о, ү→у, й→и, ё→е), so "олгии" finds "Өлгий" and "Ulaanbaatar" finds the Latin name. Spaces and hyphens are ignored.
 */
export function fold(text: string): string {
  return text.toLocaleLowerCase("mn").normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/ө/g, "о").replace(/ү/g, "у").replace(/й/g, "и").replace(/ё/g, "е").replace(/[\s\-–'’.]/g, "");
}

export type PlaceOption = { key: string; provinceCode: string; soumCode?: string; label: string; hint: string; area: boolean };

/**
 * Every selectable place, areas first and then their soums/districts, with its own names folded for search (`names`, Mongolian and
 * Latin) and the names of its aimag (`within`). Built once per locale.
 */
type SearchOption = PlaceOption & { names: string[]; within: string[] };
const optionCache = new Map<Locale, SearchOption[]>();
function placeOptions(locale: Locale): SearchOption[] {
  const cached = optionCache.get(locale);
  if (cached) return cached;
  const options: SearchOption[] = [];
  for (const area of mongoliaLocations) {
    const areaNames = [fold(area.mn), fold(area.en)];
    options.push({ key: area.code, provinceCode: area.code, label: placeName(area, undefined, locale), hint: "", area: true, names: areaNames, within: [] });
    for (const sub of area.subs) {
      options.push({
        key: sub.code, provinceCode: area.code, soumCode: sub.code, label: placeName(area, sub.code, locale), hint: loc(area, locale), area: false,
        names: [fold(sub.mn), fold(sub.en)], within: areaNames,
      });
    }
  }
  optionCache.set(locale, options);
  return options;
}

/**
 * Places matching a search, best first: an aimag or the capital whose name matches, then a soum or district whose name is exactly the
 * text, then names that start with it, then names that contain it. At most `limit`.
 */
export function searchPlaces(query: string, locale: Locale, limit = 40): PlaceOption[] {
  const needle = fold(query.trim());
  if (!needle) return [];
  const ranked: Array<[number, PlaceOption]> = [];
  for (const option of placeOptions(locale)) {
    const starts = option.names.some((name) => name.startsWith(needle));
    let rank = -1;
    if (option.area && starts) rank = 0;
    else if (option.names.includes(needle)) rank = 1;
    else if (starts) rank = 2;
    else if ([...option.names, ...option.within].some((name) => name.includes(needle))) rank = 3;
    if (rank >= 0) ranked.push([rank, option]);
  }
  return ranked.sort((a, b) => a[0] - b[0]).map(([, option]) => option).slice(0, limit);
}

/**
 * The flight route as names, in order. Round trip: back to the departure at the end, unless the last stop already is the
 * departure. The return leg is only added here, never stored as a stop.
 */
export function routeNames(departure: FlightLocation | null, stops: FlightLocation[], roundTrip: boolean): string[] {
  if (!departure) return stops.map((stop) => stop.locationName);
  const names = [departure.locationName, ...stops.map((stop) => stop.locationName)];
  const last = stops[stops.length - 1];
  if (roundTrip && stops.length > 0 && last && placeKey(last) !== placeKey(departure)) names.push(departure.locationName);
  return names;
}

/** "Улаанбаатар → Завхан аймаг → Хөвсгөл аймаг → Улаанбаатар" */
export const routeLine = (departure: FlightLocation | null, stops: FlightLocation[], roundTrip: boolean) => routeNames(departure, stops, roundTrip).join(" → ");

// The night-flight note can be changed on the admin Text screen ("All other text"). Place names stay data.
registerUiText("nightNote", { nightNote });
