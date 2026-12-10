import { unstable_cache } from "next/cache";
import { z } from "zod";
import { builtInServiceMedia, charterServices, contentOf, withContent, type CharterService, type CharterServiceId, type ServiceContent } from "@/lib/charter-services";
import { CONTENT_CACHE_SECONDS, PUBLIC_CONTENT_TAG } from "@/lib/content-cache";
import { getDatabase, type Database } from "@/lib/db";
import { STATIC_IMAGE_PATTERN, UPLOAD_KEY_PATTERN } from "@/lib/media";
import { usableMediaKind } from "@/lib/media-assets";
import { getLandingSites } from "@/lib/routes";
import type { LandingSite } from "@/lib/experiences";

// The services as the site shows them: the built-in eight (lib/charter-services.ts) with what editors saved on the admin Services
// screen (table charter_services, migration 0037). Without a database, or before the migration, the built-in services show.

type Row = { id: string; content: unknown; published: number; sort_order: number; updated_by: string; updated_at: string };

const text = (max: number) => z.string().trim().max(max);
const optional = (max: number) => z.object({ mn: text(max), en: text(max) });
const required = (max: number) => z.object({ mn: text(max).min(1), en: text(max).min(1) });
const mediaKey = z.string().max(240).refine((key) => builtInServiceMedia.has(key) || STATIC_IMAGE_PATTERN.test(key) || UPLOAD_KEY_PATTERN.test(key), "Choose a photo that finished uploading.");

export const serviceContentSchema = z.object({
  group: z.enum(["private", "business", "specialized"]),
  title: required(120),
  tagline: required(240),
  body: required(1500),
  note: optional(800),
  image: mediaKey,
  imageAlt: required(300),
  focalX: z.number().int().min(0).max(100),
  focalY: z.number().int().min(0).max(100),
  video: mediaKey.nullable(),
  gallery: z.array(mediaKey).max(12),
  facts: z.array(z.object({ label: required(80), value: required(200) })).max(10),
  groups: z.array(z.object({ label: required(100), items: z.array(required(200)).max(24) })).max(4),
  details: z.object({
    heading: optional(200),
    paragraphs: z.array(required(2500)).max(10),
    listTitle: optional(120),
    list: z.array(required(500)).max(16),
    partnerAbout: optional(800),
  }),
}) satisfies z.ZodType<ServiceContent>;

export type AdminService = {
  id: CharterServiceId;
  content: ServiceContent;
  builtIn: ServiceContent;
  /** True when an editor saved their own version (Reset brings back the built-in one). */
  edited: boolean;
  published: boolean;
  sortOrder: number;
  updatedBy: string | null;
  updatedAt: string | null;
};

async function readRows(db: Database): Promise<Row[]> {
  try {
    return (await db.prepare("SELECT id, content, published, sort_order, updated_by, updated_at FROM charter_services").all<Row>()).results;
  } catch (error) {
    if ((error as { code?: string })?.code === "42P01") return [];
    throw error;
  }
}

/** Every built-in service with its saved row, in the editors' order (services never ordered keep their built-in place). */
function merge(rows: readonly Row[]): AdminService[] {
  const byId = new Map(rows.map((row) => [row.id, row]));
  return charterServices.map((base, index): AdminService => {
    const row = byId.get(base.id);
    const builtIn = contentOf(base);
    const saved = row?.content ? serviceContentSchema.safeParse(row.content) : null;
    if (saved && !saved.success) console.error(`[services] Saved version of ${base.id} no longer fits; showing the built-in one.`, saved.error.issues[0]);
    return {
      id: base.id,
      content: saved?.success ? saved.data : builtIn,
      builtIn,
      edited: !!saved?.success,
      published: row ? row.published === 1 : true,
      sortOrder: row ? row.sort_order : index,
      updatedBy: row?.updated_by || null,
      updatedAt: row?.updated_at ?? null,
    };
  }).sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function listServicesForAdmin(db: Database): Promise<AdminService[]> {
  return merge(await readRows(db));
}

const cachedRows = unstable_cache(async (): Promise<Row[]> => {
  const db = await getDatabase();
  return db ? readRows(db) : [];
}, ["charter-services"], { tags: [PUBLIC_CONTENT_TAG], revalidate: CONTENT_CACHE_SECONDS });

/** The shown services, in order, with every edit applied. A database problem shows the built-in services rather than none. */
export async function getCharterServices(): Promise<CharterService[]> {
  let rows: Row[] = [];
  let sites: LandingSite[] = [];
  try { rows = await cachedRows(); } catch (error) { console.error("[services] Saved services unavailable", error); }
  try { sites = await getLandingSites(); } catch (error) { console.error("[services] Landing sites unavailable", error); }
  const base = new Map(charterServices.map((service) => [service.id, service]));
  return merge(rows).filter((item) => item.published).map((item) => withLandingSites(withContent(base.get(item.id)!, item.content), sites));
}

/** The airport flight's city-side list (its second list) is the landing sites on the admin Routes screen, so a helipad's name is
 *  written in one place and the service page, its request form and the helipads page agree (December 2026). */
function withLandingSites(service: CharterService, sites: readonly LandingSite[]): CharterService {
  if (service.id !== "airport-express" || !service.groups?.[1] || sites.length === 0) return service;
  const items = sites.map((site) => ({ mn: site.mn, en: site.en }));
  return { ...service, groups: service.groups.map((list, index) => (index === 1 ? { ...list, items } : list)) };
}

/** Checks the photo, film and gallery of a version about to be saved: built-in files, /img/ files, or uploads that finished. */
export async function serviceMediaProblem(db: Database, content: ServiceContent): Promise<string | null> {
  const kind = async (key: string) => (builtInServiceMedia.has(key) ? (/\.(mp4|webm)$/.test(key) ? "video" : "image") : await usableMediaKind(db, key));
  if (await kind(content.image) !== "image") return "Choose a photo that has finished uploading.";
  if (content.video && await kind(content.video) !== "video") return "Choose a film that has finished uploading.";
  for (const key of content.gallery) if (await kind(key) !== "image") return "A gallery photo has not finished uploading.";
  return null;
}
