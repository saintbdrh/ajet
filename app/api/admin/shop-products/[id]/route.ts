import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { revalidatePublicContent } from "@/lib/content-cache";
import { getDatabase } from "@/lib/db";
import { listProducts, productColumns, productFromRow, productInput, productValues, type ProductRow } from "@/lib/shop";

// One shop product: change it (including hiding it) or delete it. Past orders keep the name and price they were made with, so a
// deleted product does not change them. Both writes go to the audit log with the product as it was before.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };
type Context = { params: Promise<{ id: string }> };
const idSchema = z.string().uuid();
const fail = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status, headers: privateHeaders });

export const PATCH = apiRoute("admin-shop-product-update", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const id = idSchema.safeParse((await params).id);
  if (!id.success) return fail("Product not found.", 404);
  const parsed = productInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the product.");
  const db = await getDatabase();
  if (!db) return fail("Database is unavailable.", 503);
  const before = await db.prepare(`SELECT ${productColumns} FROM shop_products WHERE id = ?`).bind(id.data).first<ProductRow>();
  if (!before) return fail("Product not found.", 404);
  const p = parsed.data;
  const values = await productValues(db, p);
  if ("error" in values) return fail(values.error);
  if (await db.prepare("SELECT 1 FROM shop_products WHERE slug = ? AND id <> ?").bind(p.slug, id.data).first()) return fail("Another product already uses this web address.", 409);
  await db.batch([
    db.prepare(
      `UPDATE shop_products SET slug = ?, name = ?::jsonb, description = ?::jsonb, image_key = ?, price_minor = ?, stock = ?, variants = ?::jsonb,
         published = ?, placeholder = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    ).bind(p.slug, JSON.stringify(p.name), JSON.stringify(p.description), values.imageKey, values.priceMinor, p.stock, JSON.stringify(p.variants),
      p.published ? 1 : 0, p.placeholder ? 1 : 0, authorization.email, id.data),
    db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'shop_product_updated', 'shop_product', ?, ?)")
      .bind(authorization.email, id.data, JSON.stringify({ before: productFromRow(before), after: p })),
  ]);
  revalidatePublicContent();
  return NextResponse.json({ ok: true, items: await listProducts(db, { onlyPublished: false }) }, { headers: privateHeaders });
});

export const DELETE = apiRoute("admin-shop-product-delete", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const id = idSchema.safeParse((await params).id);
  if (!id.success) return fail("Product not found.", 404);
  const db = await getDatabase();
  if (!db) return fail("Database is unavailable.", 503);
  const before = await db.prepare(`SELECT ${productColumns} FROM shop_products WHERE id = ?`).bind(id.data).first<ProductRow>();
  if (!before) return fail("Product not found.", 404);
  await db.batch([
    db.prepare("DELETE FROM shop_products WHERE id = ?").bind(id.data),
    db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'shop_product_deleted', 'shop_product', ?, ?)")
      .bind(authorization.email, id.data, JSON.stringify({ before: productFromRow(before) })),
  ]);
  revalidatePublicContent();
  return NextResponse.json({ ok: true, items: await listProducts(db, { onlyPublished: false }) }, { headers: privateHeaders });
});
