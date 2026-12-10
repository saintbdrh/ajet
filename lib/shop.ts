// Server side of the shop: reads products (public pages, order check, admin) and maps database rows to ShopProduct.
// Without a database the starter products are shown, so the shop page still renders in development and builds.

import { unstable_cache } from "next/cache";
import { z } from "zod";
import { CONTENT_CACHE_SECONDS, PUBLIC_CONTENT_TAG } from "@/lib/content-cache";
import { getDatabase, type Database } from "@/lib/db";
import { usableMediaKind } from "@/lib/media-assets";
import { majorToMinor } from "@/lib/money";
import { defaultProducts, type ShopProduct, type ShopVariant } from "@/lib/shop-types";

export type ProductRow = {
  id: string; slug: string; name: unknown; description: unknown; image_key: string; price_minor: number | null; currency: string;
  stock: number | null; variants: unknown; published: number; placeholder: number; sort_order: number;
};

export const productColumns = "id, slug, name, description, image_key, price_minor, currency, stock, variants, published, placeholder, sort_order";

const text = (value: unknown, max = 400) => (typeof value === "string" ? value.slice(0, max) : "");
const localized = (value: unknown, max?: number) => {
  const source = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  return { mn: text(source.mn, max), en: text(source.en, max) };
};

export function variantsFrom(value: unknown): ShopVariant[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const variants: ShopVariant[] = [];
  for (const item of value) {
    const { id, label } = (item ?? {}) as { id?: unknown; label?: unknown };
    if (typeof id !== "string" || !/^[a-z0-9-]{1,40}$/.test(id) || seen.has(id)) continue;
    seen.add(id);
    variants.push({ id, label: localized(label, 60) });
  }
  return variants.slice(0, 12);
}

export function productFromRow(row: ProductRow): ShopProduct {
  return {
    id: row.id, slug: row.slug, name: localized(row.name, 120), description: localized(row.description, 2000), imageKey: row.image_key,
    priceMinor: row.price_minor === null ? null : Number(row.price_minor), currency: row.currency,
    stock: row.stock === null ? null : Number(row.stock), variants: variantsFrom(row.variants),
    published: row.published === 1, placeholder: row.placeholder === 1, sortOrder: Number(row.sort_order),
  };
}

export async function listProducts(db: Database, options: { onlyPublished: boolean }): Promise<ShopProduct[]> {
  const result = await db.prepare(
    `SELECT ${productColumns} FROM shop_products ${options.onlyPublished ? "WHERE published = 1" : ""} ORDER BY sort_order, created_at`,
  ).all<ProductRow>();
  return result.results.map(productFromRow);
}

/** What visitors may see, read once per cache window like the other public content and refreshed when an editor saves. */
const cachedProducts = unstable_cache(async (): Promise<ShopProduct[] | null> => {
  const db = await getDatabase();
  return db ? listProducts(db, { onlyPublished: true }) : null;
}, ["shop-products"], { tags: [PUBLIC_CONTENT_TAG], revalidate: CONTENT_CACHE_SECONDS });

/**
 * The published products. A failed read is never cached (a thrown error is not stored), so a short database outage shows the
 * starter list only while it lasts and real products, with their real ids, are back on the next request.
 */
export async function getShopProducts(): Promise<ShopProduct[]> {
  try {
    return (await cachedProducts()) ?? defaultProducts;
  } catch (error) {
    console.error("[shop] Products unavailable, showing the starter list.", error);
    return defaultProducts;
  }
}

export async function getShopProduct(slug: string): Promise<ShopProduct | null> {
  return (await getShopProducts()).find((product) => product.slug === slug) ?? null;
}

// ---- Editing (admin Shop screen) -------------------------------------------------------------------------------------------------

const localizedInput = (max: number, required: boolean) => z.object({
  mn: required ? z.string().trim().min(1).max(max) : z.string().trim().max(max),
  en: required ? z.string().trim().min(1).max(max) : z.string().trim().max(max),
});

/** What the admin Shop screen sends. Prices are typed in tögrög ("" = price on request); stock "" or null = not tracked. */
export const productInput = z.object({
  slug: z.string().trim().regex(/^[a-z0-9][a-z0-9-]{0,59}$/, "Web address: small letters, digits and dashes only."),
  name: localizedInput(120, true),
  description: localizedInput(2000, false),
  imageKey: z.string().max(300),
  price: z.string().trim().max(20).regex(/^(\d+(\.\d+)?)?$/, "Price: digits only, or empty for “price on request”."),
  stock: z.number().int().min(0).max(1_000_000).nullable(),
  variants: z.array(z.object({ id: z.string().regex(/^[a-z0-9-]{1,40}$/), label: localizedInput(60, true) })).max(12)
    .refine((list) => new Set(list.map((item) => item.id)).size === list.length, "Two options have the same name."),
  published: z.boolean(),
  placeholder: z.boolean(),
});
export type ProductInput = z.infer<typeof productInput>;

const builtInProductPhotos = new Set(defaultProducts.map((product) => product.imageKey));

/** The row values for a checked product, or what is wrong with it. */
export async function productValues(db: Database, input: ProductInput): Promise<{ error: string } | { priceMinor: number | null; imageKey: string }> {
  const imageKey = input.imageKey.trim();
  if (imageKey && !builtInProductPhotos.has(imageKey) && await usableMediaKind(db, imageKey) !== "image") return { error: "Choose a photo that has finished uploading." };
  let priceMinor: number | null = null;
  try { priceMinor = input.price ? majorToMinor(input.price, "MNT") : null; } catch (error) { return { error: error instanceof Error ? error.message : "Check the price." }; }
  return { priceMinor, imageKey };
}
