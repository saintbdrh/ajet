// Places, routes and tours from the database (server only): what the public pages show and what the admin edits.
// The browser-safe tour helpers are in lib/route-data.ts. Public reads are cached under the public-content tag, so an
// admin save (which calls revalidatePublicContent) shows up on the next visit. Each reader falls back to the built-in
// data when there is no database, so the public pages still render without one.
import { unstable_cache } from "next/cache";
import { z } from "zod";
import { CONTENT_CACHE_SECONDS, PUBLIC_CONTENT_TAG } from "@/lib/content-cache";
import { type Database, getDatabase } from "@/lib/db";
import { expressSites, type LandingSite } from "@/lib/experiences";
import { referencePlaces, type RefPlace } from "@/lib/planner";
import { defaultLakeTour, type TourData } from "@/lib/route-data";
import { formatMinorAmount, minorToMajor } from "@/lib/money";

const slug = z.string().regex(/^[a-z0-9][a-z0-9-]{1,39}$/, "Use lowercase letters, digits and hyphens.");
const name = (max: number) => z.string().trim().min(1).max(max);
const note = (max: number) => z.string().trim().max(max).default("");

/** What an editor enters for a place. A planner place needs coordinates; a landing site does not. */
export const placeFields = z.object({
  id: slug.optional(), kind: z.enum(["planner", "landing_site"]), nameMn: name(120), nameEn: name(120),
  latitude: z.number().min(-90).max(90).nullable().default(null), longitude: z.number().min(-180).max(180).nullable().default(null),
  isPublished: z.boolean().default(true), orderIndex: z.number().int().min(0).max(100000).default(0),
  // A landing site's photo on the home page's Helipads cards (migration 0058); none: one of the shared home-pad photos.
  imageKey: z.string().trim().min(1).max(300).nullable().default(null),
  focalX: z.number().int().min(0).max(100).default(50), focalY: z.number().int().min(0).max(100).default(50),
}).refine((place) => (place.latitude === null) === (place.longitude === null), { path: ["latitude"], message: "Enter both latitude and longitude, or neither." })
  .refine((place) => place.kind !== "planner" || place.latitude !== null, { path: ["latitude"], message: "A planner place needs coordinates." });
export type PlaceFields = z.infer<typeof placeFields>;

const stopFields = z.object({ position: z.number().int().min(1).max(30), variant: z.string().regex(/^[a-z0-9][a-z0-9-]{0,19}$/).nullable().default(null), mn: name(120), en: name(120) });

/** What an editor enters for a route or tour. Stops and the package price belong to tours; a standard route has two places. */
export const routeFields = z.object({
  id: slug.optional(), kind: z.enum(["standard", "tour"]), nameMn: name(160), nameEn: name(160),
  fromPlace: slug.nullable().default(null), toPlace: slug.nullable().default(null),
  flightMinutes: z.number().int().min(1).max(2000).nullable().default(null),
  noteMn: note(600), noteEn: note(600), pricingItemId: z.string().trim().max(80).nullable().default(null), showPrice: z.boolean().default(false),
  packagePrice: z.number().positive().max(1_000_000_000).nullable().default(null), packageCurrency: z.enum(["MNT", "USD"]).nullable().default(null),
  packageParty: z.number().int().min(1).max(50).nullable().default(null),
  noticeMn: note(400), noticeEn: note(400),
  isPublished: z.boolean().default(true), orderIndex: z.number().int().min(0).max(100000).default(0),
  stops: z.array(stopFields).max(40).default([]),
}).refine((route) => route.kind !== "standard" || (route.fromPlace !== null && route.toPlace !== null && route.fromPlace !== route.toPlace), { path: ["toPlace"], message: "Choose two different places." })
  .refine((route) => (route.packagePrice === null) === (route.packageCurrency === null) && (route.packagePrice === null) === (route.packageParty === null), { path: ["packagePrice"], message: "Enter the price, currency and party size together, or none of them." });
export type RouteFields = z.infer<typeof routeFields>;

// --- Public readers (cached) ---------------------------------------------------

/** The planner's reference places: published planner places, or the built-in four when fewer than two are published. */
export const getReferencePlaces = unstable_cache(async (): Promise<RefPlace[]> => {
  const db = await getDatabase();
  if (!db) return referencePlaces;
  const rows = (await db.prepare("SELECT id, name_mn, name_en, latitude, longitude FROM route_places WHERE kind = 'planner' AND is_published = 1 AND latitude IS NOT NULL ORDER BY order_index, id")
    .all<{ id: string; name_mn: string; name_en: string; latitude: number; longitude: number }>()).results;
  return rows.length >= 2 ? rows.map((row) => ({ id: row.id, mn: row.name_mn, en: row.name_en, lat: row.latitude, lng: row.longitude })) : referencePlaces;
}, ["route-places-planner"], { tags: [PUBLIC_CONTENT_TAG], revalidate: CONTENT_CACHE_SECONDS });

/** The city landing sites the airport express offers: published ones, or the built-in three when none are published. */
export const getLandingSites = unstable_cache(async (): Promise<LandingSite[]> => {
  const db = await getDatabase();
  if (!db) return expressSites.map((site) => ({ ...site }));
  const rows = (await db.prepare("SELECT id, name_mn, name_en, latitude, longitude, image_key, focal_x, focal_y FROM route_places WHERE kind = 'landing_site' AND is_published = 1 ORDER BY order_index, id")
    .all<{ id: string; name_mn: string; name_en: string; latitude: number | null; longitude: number | null; image_key: string | null; focal_x: number; focal_y: number }>()).results;
  return rows.length
    ? rows.map((row) => ({ id: row.id, mn: row.name_mn, en: row.name_en, latitude: row.latitude, longitude: row.longitude, ...(row.image_key ? { photo: { key: row.image_key, focalX: row.focal_x, focalY: row.focal_y } } : {}) }))
    : expressSites.map((site) => ({ ...site }));
}, ["route-places-landing"], { tags: [PUBLIC_CONTENT_TAG], revalidate: CONTENT_CACHE_SECONDS });

/** The Khagiin Khar Lake tour: its stops and published package price. */
export const getLakeTour = unstable_cache(async (): Promise<TourData> => {
  const db = await getDatabase();
  if (!db) return defaultLakeTour;
  const route = await db.prepare("SELECT id, package_price_minor, package_currency, package_party FROM routes WHERE id = 'khagiin-khar' AND kind = 'tour'")
    .first<{ id: string; package_price_minor: number | null; package_currency: string | null; package_party: number | null }>();
  if (!route) return defaultLakeTour;
  const stops = (await db.prepare("SELECT position, variant, name_mn, name_en FROM route_stops WHERE route_id = 'khagiin-khar' ORDER BY position, id")
    .all<{ position: number; variant: string | null; name_mn: string; name_en: string }>()).results;
  return {
    id: route.id, priceMinor: route.package_price_minor, currency: route.package_currency, party: route.package_party,
    stops: stops.length ? stops.map((stop) => ({ position: stop.position, variant: stop.variant, mn: stop.name_mn, en: stop.name_en })) : defaultLakeTour.stops,
  };
}, ["route-lake-tour"], { tags: [PUBLIC_CONTENT_TAG], revalidate: CONTENT_CACHE_SECONDS });

export type PublicRoute = { id: string; nameMn: string; nameEn: string; from: RefPlace; to: RefPlace; minutes: number | null; noteMn: string; noteEn: string; priceLabel: string | null };

/** Published standard routes between two published planner places, for the planner's suggestions. */
export const getPublishedRoutes = unstable_cache(async (): Promise<PublicRoute[]> => {
  const db = await getDatabase();
  if (!db) return [];
  const rows = (await db.prepare(
    `SELECT r.id, r.name_mn, r.name_en, r.flight_minutes, r.note_mn, r.note_en, r.show_price,
            f.id AS f_id, f.name_mn AS f_mn, f.name_en AS f_en, f.latitude AS f_lat, f.longitude AS f_lng,
            t.id AS t_id, t.name_mn AS t_mn, t.name_en AS t_en, t.latitude AS t_lat, t.longitude AS t_lng,
            p.amount_minor, p.currency, p.is_published AS price_published
     FROM routes r
     JOIN route_places f ON f.id = r.from_place AND f.kind = 'planner' AND f.is_published = 1
     JOIN route_places t ON t.id = r.to_place AND t.kind = 'planner' AND t.is_published = 1
     LEFT JOIN pricing_items p ON p.id = r.pricing_item_id
     WHERE r.kind = 'standard' AND r.is_published = 1 ORDER BY r.order_index, r.id`,
  ).all<Record<string, string | number | null>>()).results;
  return rows.map((row) => ({
    id: String(row.id), nameMn: String(row.name_mn), nameEn: String(row.name_en), minutes: row.flight_minutes === null ? null : Number(row.flight_minutes),
    noteMn: String(row.note_mn), noteEn: String(row.note_en),
    from: { id: String(row.f_id), mn: String(row.f_mn), en: String(row.f_en), lat: Number(row.f_lat), lng: Number(row.f_lng) },
    to: { id: String(row.t_id), mn: String(row.t_mn), en: String(row.t_en), lat: Number(row.t_lat), lng: Number(row.t_lng) },
    // A price is shown only when the editor chose to show it AND the linked internal price is published.
    priceLabel: row.show_price === 1 && row.amount_minor !== null && row.price_published === 1 ? formatMinorAmount(Number(row.amount_minor), String(row.currency), "en-US") : null,
  }));
}, ["route-standard"], { tags: [PUBLIC_CONTENT_TAG], revalidate: CONTENT_CACHE_SECONDS });

// --- Admin readers -------------------------------------------------------------

export type AdminPlace = { id: string; kind: string; nameMn: string; nameEn: string; latitude: number | null; longitude: number | null; isPublished: boolean; orderIndex: number; imageKey: string | null; focalX: number; focalY: number; updatedAt: string };
export async function listPlaces(db: Database): Promise<AdminPlace[]> {
  const rows = await db.prepare("SELECT id, kind, name_mn, name_en, latitude, longitude, is_published, order_index, image_key, focal_x, focal_y, updated_at FROM route_places ORDER BY kind, order_index, id")
    .all<{ id: string; kind: string; name_mn: string; name_en: string; latitude: number | null; longitude: number | null; is_published: number; order_index: number; image_key: string | null; focal_x: number; focal_y: number; updated_at: string }>();
  return rows.results.map((row) => ({ id: row.id, kind: row.kind, nameMn: row.name_mn, nameEn: row.name_en, latitude: row.latitude, longitude: row.longitude, isPublished: row.is_published === 1, orderIndex: row.order_index, imageKey: row.image_key, focalX: row.focal_x, focalY: row.focal_y, updatedAt: row.updated_at }));
}

export type AdminRoute = {
  id: string; kind: string; nameMn: string; nameEn: string; fromPlace: string | null; toPlace: string | null; flightMinutes: number | null;
  noteMn: string; noteEn: string; pricingItemId: string | null; showPrice: boolean;
  packagePrice: number | null; packageCurrency: string | null; packageParty: number | null; noticeMn: string; noticeEn: string;
  isPublished: boolean; orderIndex: number; updatedAt: string; stops: Array<{ position: number; variant: string | null; mn: string; en: string }>;
};
export async function listRoutes(db: Database): Promise<AdminRoute[]> {
  const rows = await db.prepare(
    `SELECT id, kind, name_mn, name_en, from_place, to_place, flight_minutes, note_mn, note_en, pricing_item_id, show_price,
            package_price_minor, package_currency, package_party, notice_mn, notice_en, is_published, order_index, updated_at
     FROM routes ORDER BY kind, order_index, id`,
  ).all<{ id: string; kind: string; name_mn: string; name_en: string; from_place: string | null; to_place: string | null; flight_minutes: number | null; note_mn: string; note_en: string; pricing_item_id: string | null; show_price: number; package_price_minor: number | null; package_currency: string | null; package_party: number | null; notice_mn: string; notice_en: string; is_published: number; order_index: number; updated_at: string }>();
  const stops = await db.prepare("SELECT route_id, position, variant, name_mn, name_en FROM route_stops ORDER BY route_id, position, id")
    .all<{ route_id: string; position: number; variant: string | null; name_mn: string; name_en: string }>();
  return rows.results.map((row) => ({
    id: row.id, kind: row.kind, nameMn: row.name_mn, nameEn: row.name_en, fromPlace: row.from_place, toPlace: row.to_place, flightMinutes: row.flight_minutes,
    noteMn: row.note_mn, noteEn: row.note_en, pricingItemId: row.pricing_item_id, showPrice: row.show_price === 1,
    packagePrice: row.package_price_minor === null || !row.package_currency ? null : minorToMajor(row.package_price_minor, row.package_currency), packageCurrency: row.package_currency, packageParty: row.package_party,
    noticeMn: row.notice_mn, noticeEn: row.notice_en, isPublished: row.is_published === 1, orderIndex: row.order_index, updatedAt: row.updated_at,
    stops: stops.results.filter((stop) => stop.route_id === row.id).map((stop) => ({ position: stop.position, variant: stop.variant, mn: stop.name_mn, en: stop.name_en })),
  }));
}

// --- Writing helpers -------------------------------------------------------------

export { slugify } from "@/lib/route-data";

/** A free id for a new row of `table`: the slug itself, or the slug with -2, -3 … */
export async function freeId(db: Database, table: "route_places" | "routes", base: string): Promise<string> {
  for (let n = 1; n < 100; n += 1) {
    const candidate = n === 1 ? base : `${base.slice(0, 33)}-${n}`;
    if (!(await db.prepare(`SELECT id FROM ${table} WHERE id = ?`).bind(candidate).first())) return candidate;
  }
  return `${base.slice(0, 28)}-${crypto.randomUUID().slice(0, 8)}`;
}
