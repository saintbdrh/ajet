import type { Locale } from "@/lib/i18n";
import { mongoliaLocations, type LocationArea } from "@/lib/mongolia-locations";
import { placeName } from "@/lib/flight-locations";
import type { PlannerPoint } from "@/lib/planner";

// The capital, the 21 aimags and their soums and districts as points with coordinates, for the booking bar's place picker (and the
// request page, which must recognise them by name). Coordinates are the aimag or soum centre (OpenStreetMap, December 2026): they give a
// straight-line distance, never an approved landing site. A soum without coordinates is left out of the picker.

export type AreaPoints = { area: LocationArea; centre: PlannerPoint | null; subs: PlannerPoint[] };

const cache = new Map<Locale, AreaPoints[]>();

export function areaPoints(locale: Locale): AreaPoints[] {
  const known = cache.get(locale);
  if (known) return known;
  const list = mongoliaLocations.map((area) => ({
    area,
    centre: area.lat !== undefined && area.lng !== undefined ? { id: `area-${area.code}`, name: placeName(area, undefined, locale), lat: area.lat, lng: area.lng } : null,
    subs: area.subs.flatMap((sub) => (sub.lat !== undefined && sub.lng !== undefined ? [{ id: `area-${sub.code}`, name: placeName(area, sub.code, locale), lat: sub.lat, lng: sub.lng }] : [])),
  }));
  cache.set(locale, list);
  return list;
}

/** Every aimag, soum and district point in one list. */
export const allAreaPoints = (locale: Locale): PlannerPoint[] => areaPoints(locale).flatMap((item) => [...(item.centre ? [item.centre] : []), ...item.subs]);
