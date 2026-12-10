import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { revalidatePublicContent } from "@/lib/content-cache";
import { getDatabase } from "@/lib/db";
import { listProducts, productInput, productValues } from "@/lib/shop";

// Shop products (owners and content editors): every product, adding one, and the order they are shown in. Orders themselves are
// on the Inbox screen. Each write goes to the audit log.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };
const orderSchema = z.object({ order: z.array(z.string().uuid()).min(1).max(200) });
const fail = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status, headers: privateHeaders });

export const GET = apiRoute("admin-shop-products", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return fail("Database is unavailable.", 503);
  return NextResponse.json({ ok: true, items: await listProducts(db, { onlyPublished: false }) }, { headers: privateHeaders });
});

export const POST = apiRoute("admin-shop-product-create", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = productInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the product.");
  const db = await getDatabase();
  if (!db) return fail("Database is unavailable.", 503);
  const p = parsed.data;
  const values = await productValues(db, p);
  if ("error" in values) return fail(values.error);
  if (await db.prepare("SELECT 1 FROM shop_products WHERE slug = ?").bind(p.slug).first()) return fail("Another product already uses this web address.", 409);
  const last = await db.prepare("SELECT COALESCE(MAX(sort_order), 0) AS top FROM shop_products").first<{ top: number }>();
  const id = crypto.randomUUID();
  await db.batch([
    db.prepare(
      `INSERT INTO shop_products (id, slug, name, description, image_key, price_minor, currency, stock, variants, published, placeholder, sort_order, updated_by)
       VALUES (?, ?, ?::jsonb, ?::jsonb, ?, ?, 'MNT', ?, ?::jsonb, ?, ?, ?, ?)`,
    ).bind(id, p.slug, JSON.stringify(p.name), JSON.stringify(p.description), values.imageKey, values.priceMinor, p.stock,
      JSON.stringify(p.variants), p.published ? 1 : 0, p.placeholder ? 1 : 0, Number(last?.top ?? 0) + 10, authorization.email),
    db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'shop_product_created', 'shop_product', ?, ?)")
      .bind(authorization.email, id, JSON.stringify({ after: p })),
  ]);
  revalidatePublicContent();
  return NextResponse.json({ ok: true, items: await listProducts(db, { onlyPublished: false }) }, { headers: privateHeaders });
});

/** The order of the whole list: each product's place. */
export const PUT = apiRoute("admin-shop-products-order", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = orderSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("Check the order.");
  const db = await getDatabase();
  if (!db) return fail("Database is unavailable.", 503);
  await db.batch([
    ...parsed.data.order.map((id, index) => db.prepare("UPDATE shop_products SET sort_order = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
      .bind((index + 1) * 10, authorization.email, id)),
    db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'shop_products_reordered', 'shop_product', '', ?)")
      .bind(authorization.email, JSON.stringify({ order: parsed.data.order })),
  ]);
  revalidatePublicContent();
  return NextResponse.json({ ok: true, items: await listProducts(db, { onlyPublished: false }) }, { headers: privateHeaders });
});
