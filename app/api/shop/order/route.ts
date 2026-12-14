import { NextResponse } from "next/server";
import { z } from "zod";
import { apiRoute } from "@/lib/api-route";
import { getDatabase } from "@/lib/db";
import { getSettings } from "@/lib/env";
import { localized } from "@/lib/inbox-types";
import { formatMinorAmount } from "@/lib/money";
import { notifyStaff } from "@/lib/notifications";
import { clientIp, rateLimited } from "@/lib/rate-limit";
import { listProducts } from "@/lib/shop";
import { cleanCart, MAX_CART_LINES, priceCart } from "@/lib/shop-types";
import { readJson, verifyTurnstile } from "@/lib/intake";

// A shop order REQUEST (public). The server prices the cart itself from the products in the database; the browser only says
// which products, options and quantities. Nothing is paid or confirmed here: the team answers by phone or email.
export const runtime = "nodejs";

const schema = z.object({
  idempotencyKey: z.string().uuid(),
  locale: z.enum(["mn", "en"]),
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^[0-9+()\-\s]{6,30}$/),
  email: z.union([z.literal(""), z.string().trim().email().max(120)]).optional(),
  address: z.string().trim().max(400).optional(),
  note: z.string().trim().max(1000).optional(),
  lines: z.array(z.object({ productId: z.string().max(64), variant: z.string().max(40).optional(), qty: z.number().int().min(1).max(100) })).min(1).max(MAX_CART_LINES),
  token: z.string().max(2048).optional(),
});

const fail = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status });

export const POST = apiRoute("shop-order-request", async (request: Request) => {
  const ip = clientIp(request, await getSettings());
  if (await rateLimited(await getDatabase().catch(() => null), "shop-order", ip, 5, 600)) return fail("rate_limited", 429);
  const body = await readJson(request, 16_384);
  if ("error" in body) return body.error === "too_large" ? fail("request_too_large", 413) : fail("bad_json", 400);
  const raw = body.value;
  // A hidden field only bots fill in: pretend it worked and store nothing.
  if (typeof raw === "object" && raw !== null && "website" in raw && typeof raw.website === "string" && raw.website.length > 0) {
    return NextResponse.json({ ok: true, id: "S-0" });
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) return fail("invalid", 400);
  const d = parsed.data;

  const env = await getSettings();
  const captcha = await verifyTurnstile(d.token, ip, env.TURNSTILE_SECRET_KEY, new URL(request.url).hostname);
  if (captcha === null) {
    console.error("[shop] Turnstile is required in production but is not configured.");
    return fail("protection_not_configured", 503);
  }
  if (!captcha) return fail("captcha", 400);

  const db = await getDatabase();
  if (!db) {
    console.error("[shop] Database is unavailable; refusing to accept an unpersisted order.");
    return fail("persistence_unavailable", 503);
  }

  const duplicate = await db.prepare("SELECT id FROM shop_orders WHERE idempotency_key = ?").bind(d.idempotencyKey).first<{ id: string }>();
  if (duplicate) return NextResponse.json({ ok: true, id: duplicate.id });

  const products = await listProducts(db, { onlyPublished: true });
  const asked = cleanCart(d.lines.map((line) => ({ ...line, variant: line.variant ?? "" })));
  const priced = priceCart(asked, products);
  if (priced.mixedCurrency) return fail("mixed_currency", 400);
  // Something in the cart is gone, unpublished, or asked for more than is in stock: let the visitor see the current cart.
  if (priced.lines.length !== asked.length || priced.lines.some((item, index) => item.line.qty !== asked[index]?.qty)) return fail("items_changed", 409);

  const items = priced.lines.map(({ line, product, unitMinor }) => ({
    productId: product.id, slug: product.slug, name: product.name, qty: line.qty, unitMinor,
    variant: product.variants.find((variant) => variant.id === line.variant)?.label ?? null,
  }));
  const id = `S-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  try {
    await db.prepare(
      `INSERT INTO shop_orders (id, idempotency_key, locale, name, phone, email, address, note, items, total_minor, currency)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?::jsonb, ?, ?)`,
    ).bind(id, d.idempotencyKey, d.locale, d.name, d.phone, d.email ?? "", d.address ?? "", d.note ?? "", JSON.stringify(items), priced.totalMinor, priced.currency).run();
  } catch (error) {
    // The same submit may have won the insert a moment ago.
    const again = await db.prepare("SELECT id FROM shop_orders WHERE idempotency_key = ?").bind(d.idempotencyKey).first<{ id: string }>();
    if (again) return NextResponse.json({ ok: true, id: again.id });
    console.error("[shop] Could not store the order request.", error);
    return fail("persistence_failed", 503);
  }
  // The order request is saved. Tell the team (lib/notifications.ts queues and retries); a failure here never loses the order.
  try {
    const lines = items.map((item) => `${localized(item.name, "mn")}${item.variant ? ` (${localized(item.variant, "mn")})` : ""} × ${item.qty}`);
    const total = priced.totalMinor === null ? "үнийг тохиролцоно / price on request" : formatMinorAmount(priced.totalMinor, priced.currency, "mn");
    await notifyStaff(db, env, "shop_order_received", {
      quoteId: id, name: d.name, phone: d.phone, email: d.email || undefined, route: d.address || undefined,
      notes: [...lines, `= ${total}`, d.note].filter(Boolean).join("\n"), requestLocale: d.locale,
    });
  } catch (alertError) {
    console.error(`[shop] ${id} is stored, but its team alert could not be queued.`, alertError);
  }
  return NextResponse.json({ ok: true, id });
});
