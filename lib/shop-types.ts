// The shop's types and wording. Browser-safe (no database). The shop shows details and prices only: there is no cart, order form or
// payment. A price of null is shown as "price on request", stock of null means the stock is not tracked.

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

/** The starter products, used when no database is configured (kept equal to the ones migration 0021 adds). */
export const defaultProducts: ShopProduct[] = [
  {
    id: "default-cashmere-hat", slug: "cashmere-hat", imageKey: "/img/shop/caps-wool.jpg", priceMinor: null, currency: "MNT", stock: null, variants: [], published: true, placeholder: true, sortOrder: 10,
    name: { mn: "Дөрвөн улирлын ноолууран малгай", en: "Four-season cashmere hat" },
    description: { mn: "Дөрвөн улиралд өмсөх ноолууран малгай. Дэлгэрэнгүй мэдээллийг удахгүй нэмнэ.", en: "A cashmere hat for all four seasons. Full details coming soon." },
  },
  {
    id: "default-summer-cap", slug: "summer-cap", imageKey: "/img/shop/cap-navy.jpg", priceMinor: null, currency: "MNT", stock: null, variants: [], published: true, placeholder: true, sortOrder: 20,
    name: { mn: "Зуны саравчтай малгай", en: "Summer visor / baseball cap" },
    description: { mn: "Зуны улиралд зориулсан саравчтай малгай. Дэлгэрэнгүй мэдээллийг удахгүй нэмнэ.", en: "A light cap for summer. Full details coming soon." },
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

export const inStock = (product: Pick<ShopProduct, "stock">): boolean => product.stock === null || product.stock > 0;

export const shopText = {
  mn: {
    title: "Мерч", kicker: "A-Jet Лоунж", buy: "Мерч үзэх",
    intro: "A-JET-ийн малгай, дурсгалын зүйлс. Захиалга өгөх бол манай багтай утсаар холбогдоно уу.",
    empty: "Одоогоор бүтээгдэхүүн байхгүй байна.", back: "Бүх бүтээгдэхүүн",
    placeholderNote: "Үнэ, дэлгэрэнгүй мэдээллийг удахгүй нийтэлнэ.", outOfStock: "Дууссан", order: "Захиалга өгөх бол холбогдоно уу",
  },
  en: {
    title: "Merch", kicker: "A-Jet Lounge", buy: "View the merch",
    intro: "Caps and keepsakes from A-JET. Please call our team to order.",
    empty: "There are no products yet.", back: "All products",
    placeholderNote: "Price and details are coming soon.", outOfStock: "Sold out", order: "Get in touch to order",
  },
} as const;

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("shop", shopText);
