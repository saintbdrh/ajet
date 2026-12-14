// The shop's types, wording and cart rules. Browser-safe (no database): the shop pages, the cart and the server's order check all use it.
//
// Checkout is an order REQUEST: nothing is paid and nothing is confirmed until the team answers. A price of null is shown as
// "price on request", stock of null means the stock is not tracked.

import { formatMinorAmount } from "@/lib/money";
import type { Locale } from "@/lib/i18n";
import { registerUiText } from "@/lib/ui-text-registry";
import { pageText } from "@/lib/text/page-text";

export type Localized = { mn: string; en: string };
export type ShopVariant = { id: string; label: Localized };
export type ShopProduct = {
  id: string;
  slug: string;
  name: Localized;
  description: Localized;
  imageKey: string;
  priceMinor: number | null;
  currency: string;
  stock: number | null;
  variants: ShopVariant[];
  published: boolean;
  placeholder: boolean;
  sortOrder: number;
};

export type CartLine = { productId: string; variant: string; qty: number };

export const MAX_LINE_QTY = 20;
export const MAX_CART_LINES = 20;
export const CART_STORAGE_KEY = "ajet-cart-v1";

export const orderStatuses = ["requested", "confirmed", "fulfilled", "cancelled"] as const;
export type OrderStatus = (typeof orderStatuses)[number];

/** The starter products, used when no database is configured (kept equal to the ones migration 0021 adds). */
export const defaultProducts: ShopProduct[] = [
  {
    id: "default-cashmere-hat", slug: "cashmere-hat", imageKey: "/img/shop/caps-wool.jpg", priceMinor: null, currency: "MNT", stock: null, variants: [], published: true, placeholder: true, sortOrder: 10,
    name: { mn: "Дөрвөн улирлын ноолууран малгай", en: "Four-season cashmere hat" },
    description: { mn: "Дөрвөн улиралд өмсөх ноолууран малгай. Дэлгэрэнгүй мэдээллийг удахгүй нэмнэ.", en: "A cashmere hat for all four seasons. Full details coming soon." },
  },
  {
    id: "default-summer-cap", slug: "summer-cap", imageKey: "/img/shop/cap-navy.jpg", priceMinor: null, currency: "MNT", stock: null, variants: [], published: true, placeholder: true, sortOrder: 20,
    name: { mn: "Зуны нарны халхавчтай малгай", en: "Summer visor / baseball cap" },
    description: { mn: "Зуны улиралд зориулсан нарны халхавчтай малгай. Дэлгэрэнгүй мэдээллийг удахгүй нэмнэ.", en: "A light cap for summer. Full details coming soon." },
  },
  {
    id: "default-signal-whistle", slug: "signal-whistle", imageKey: "/img/shop/whistle.jpg", priceMinor: null, currency: "MNT", stock: null, variants: [], published: true, placeholder: true, sortOrder: 30,
    name: { mn: "Титан аврах дохионы шүгэл", en: "Titanium emergency signal whistle" },
    description: { mn: "Яаралтай үед дохио өгөх титан шүгэл. Дэлгэрэнгүй мэдээллийг удахгүй нэмнэ.", en: "A titanium whistle for emergency signalling. Full details coming soon." },
  },
];

export const priceLabel = (product: Pick<ShopProduct, "priceMinor" | "currency">, locale: Locale): string =>
  product.priceMinor === null
    ? (pageText[locale === "mn" ? "mn" : "en"].shopPrice.priceOnRequest)
    : formatMinorAmount(product.priceMinor, product.currency, locale);

/** Can this much be ordered? Untracked stock (null) always can; the limit per line applies either way. */
export const maxQuantity = (product: Pick<ShopProduct, "stock">): number =>
  Math.min(MAX_LINE_QTY, product.stock === null ? MAX_LINE_QTY : product.stock);

export const inStock = (product: Pick<ShopProduct, "stock">): boolean => product.stock === null || product.stock > 0;

/** Cleans a cart read from storage or a request: valid ids, whole quantities 1..20, one line per product and variant. */
export function cleanCart(raw: unknown): CartLine[] {
  if (!Array.isArray(raw)) return [];
  const lines = new Map<string, CartLine>();
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const { productId, variant, qty } = item as Record<string, unknown>;
    if (typeof productId !== "string" || !/^[0-9a-zA-Z-]{1,64}$/.test(productId)) continue;
    const variantId = typeof variant === "string" && /^[a-z0-9-]{1,40}$/.test(variant) ? variant : "";
    const quantity = Math.trunc(Number(qty));
    if (!Number.isFinite(quantity) || quantity < 1) continue;
    const key = `${productId}|${variantId}`;
    const existing = lines.get(key);
    lines.set(key, { productId, variant: variantId, qty: Math.min(MAX_LINE_QTY, (existing?.qty ?? 0) + quantity) });
  }
  return [...lines.values()].slice(0, MAX_CART_LINES);
}

export type PricedLine = { line: CartLine; product: ShopProduct; unitMinor: number | null; lineMinor: number | null };
export type CartTotals = {
  lines: PricedLine[];
  /** Sum of the priced lines, or null when no line has a price. */
  totalMinor: number | null;
  /** True when some line has no price yet: the team confirms the full price. */
  priceToConfirm: boolean;
  currency: string;
  /** More than one currency in one cart cannot be added up; the order is refused. */
  mixedCurrency: boolean;
};

/** Prices a cart from the products' current data. Lines whose product is gone or unpublished are dropped. */
export function priceCart(cart: readonly CartLine[], products: readonly ShopProduct[]): CartTotals {
  const byId = new Map(products.filter((product) => product.published).map((product) => [product.id, product]));
  const lines: PricedLine[] = [];
  for (const line of cart) {
    const product = byId.get(line.productId);
    if (!product) continue;
    if (line.variant && !product.variants.some((variant) => variant.id === line.variant)) continue;
    const qty = Math.min(line.qty, maxQuantity(product));
    if (qty < 1) continue;
    const unitMinor = product.priceMinor;
    lines.push({ line: { ...line, qty }, product, unitMinor, lineMinor: unitMinor === null ? null : unitMinor * qty });
  }
  const currencies = new Set(lines.map((item) => item.product.currency));
  const priced = lines.filter((item) => item.lineMinor !== null);
  return {
    lines,
    totalMinor: priced.length ? priced.reduce((sum, item) => sum + (item.lineMinor ?? 0), 0) : null,
    priceToConfirm: lines.some((item) => item.lineMinor === null),
    currency: lines[0]?.product.currency ?? "MNT",
    mixedCurrency: currencies.size > 1,
  };
}

export const shopText = {
  mn: {
    title: "Мерч", kicker: "A-Jet Лоунж", buy: "Мерч худалдаж авах",
    intro: "Тэнгэрийн дурсамжийг газар дээр авч үлдээрэй. Малгай, дурсгалын зүйлсийг нислэгтэйгээ адил анхааралтай бүтээсэн. Захиалахдаа манай багт залгаарай.",
    empty: "Одоогоор бүтээгдэхүүн алга.", back: "Бүх бүтээгдэхүүн", add: "Сагсанд нэмэх", added: "Сагсанд нэмлээ",
    placeholderNote: "Үнэ, дэлгэрэнгүй мэдээлэл удахгүй нэмэгдэнэ.", outOfStock: "Дууссан", onlyLeft: "Үлдэгдэл",
    variant: "Сонголт", chooseVariant: "Сонголтоо хийнэ үү", quantity: "Тоо ширхэг", cart: "Сагс", viewCart: "Сагс харах",
    cartEmpty: "Таны сагс хоосон байна.", remove: "Хасах", subtotal: "Нийт", priceToConfirm: "Үнэ тодорхойгүй бүтээгдэхүүнийг манай баг баталгаажуулна.",
    checkout: "Захиалгын хүсэлт", checkoutIntro: "Холбоо барих мэдээллээ үлдээнэ үү. Бид бүтээгдэхүүн, үнэ, хүргэлтийг тохиролцохоор холбогдоно. Төлбөр одоохондоо авахгүй.",
    name: "Овог нэр", phone: "Утас", email: "И-мэйл (заавал биш)", address: "Хүргэлтийн хаяг (заавал биш)", note: "Нэмэлт тайлбар (заавал биш)",
    send: "Захиалгын хүсэлт илгээх", sending: "Илгээж байна...", fixErrors: "Талбаруудаа шалгана уу.",
    successTitle: "Таны захиалгын хүсэлтийг хүлээн авлаа", reference: "Дугаар",
    successBody: "Энэ нь баталгаажсан захиалга биш. Манай баг бүтээгдэхүүний боломж, үнэ, хүргэлтийг шалгаад тантай холбогдоно.",
    error: "Илгээж чадсангүй. Дахин оролдох эсвэл утсаар холбогдоно уу.", mixed: "Өөр валюттай бүтээгдэхүүнийг нэг захиалгад хамтад нь илгээх боломжгүй.",
    gone: "Сагсан дахь зарим бүтээгдэхүүн байхгүй болсон тул хасагдлаа.", tooMany: "Үлдэгдлээс илүү захиалах боломжгүй.",
  },
  en: {
    title: "Merch", kicker: "A-Jet Lounge", buy: "Shop the merch",
    intro: "Keep a little of the sky with you. Caps and keepsakes, made with the same care as our flights. Call our team to order.",
    empty: "There are no products yet.", back: "All products", add: "Add to cart", added: "Added to cart",
    placeholderNote: "Price and details are coming soon.", outOfStock: "Sold out", onlyLeft: "Left",
    variant: "Option", chooseVariant: "Choose an option", quantity: "Quantity", cart: "Cart", viewCart: "View cart",
    cartEmpty: "Your cart is empty.", remove: "Remove", subtotal: "Total", priceToConfirm: "Our team confirms the price of items that have none yet.",
    checkout: "Order request", checkoutIntro: "Leave your contact details. We will get in touch to agree the products, price and delivery. No payment is taken yet.",
    name: "Full name", phone: "Phone", email: "Email (optional)", address: "Delivery address (optional)", note: "Anything else (optional)",
    send: "Send order request", sending: "Sending...", fixErrors: "Please check the fields.",
    successTitle: "We have received your order request", reference: "Reference",
    successBody: "This is not a confirmed order. Our team will check availability, price and delivery, then contact you.",
    error: "Could not send. Please try again or contact us by phone.", mixed: "Products in different currencies cannot be sent in one order.",
    gone: "Some items in your cart are no longer available and were removed.", tooMany: "You cannot order more than is in stock.",
  },
} as const;

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("shop", shopText);
