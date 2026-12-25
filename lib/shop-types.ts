// The shop's types and wording. Browser-safe (no database). The shop shows details and prices only: there is no cart, order form or
// payment. A price of null is shown as "price on request", stock of null means the stock is not tracked.

import { formatMinorAmount } from "@/lib/money";
import type { Locale } from "@/lib/i18n";
import { registerUiText } from "@/lib/ui-text-registry";
import { pageText } from "@/lib/text/page-text";
import { withZh } from "@/lib/zh";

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

/** The starter products, used when no database is configured (kept equal to the ones migrations 0021, 0066 and 0074 add). */
export const defaultProducts: ShopProduct[] = [
  {
    id: "default-cashmere-hat", slug: "cashmere-hat", imageKey: "/img/shop/cap-tan.webp", priceMinor: null, currency: "MNT", stock: null, variants: [], published: true, placeholder: true, sortOrder: 10,
    name: { mn: "Дөрвөн улирлын ноолууран малгай", en: "Four-season cashmere hat" },
    description: { mn: "Дөрвөн улиралд өмсөх ноолууран малгай. Дэлгэрэнгүй мэдээллийг удахгүй нэмнэ.", en: "A cashmere hat for all four seasons. Full details coming soon." },
  },
  {
    id: "default-summer-cap", slug: "summer-cap", imageKey: "/img/shop/cap-black.webp", priceMinor: null, currency: "MNT", stock: null, variants: [], published: true, placeholder: true, sortOrder: 20,
    name: { mn: "Зуны саравчтай малгай", en: "Summer visor / baseball cap" },
    description: { mn: "Зуны улиралд зориулсан саравчтай малгай. Дэлгэрэнгүй мэдээллийг удахгүй нэмнэ.", en: "A light cap for summer. Full details coming soon." },
  },
  {
    id: "default-signal-whistle", slug: "signal-whistle", imageKey: "/img/shop/whistle-titanium.webp", priceMinor: null, currency: "MNT", stock: null, variants: [], published: true, placeholder: true, sortOrder: 30,
    name: { mn: "Титан шүгэл", en: "Titanium whistle" },
    description: { mn: "Яаралтай үед дохио өгөх титан шүгэл. Дэлгэрэнгүй мэдээллийг удахгүй нэмнэ.", en: "A titanium whistle for emergency signalling. Full details coming soon." },
  },
  {
    id: "default-tote-bag", slug: "tote-bag", imageKey: "/img/shop/totebag.webp", priceMinor: null, currency: "MNT", stock: null, variants: [], published: true, placeholder: true, sortOrder: 40,
    name: { mn: "Даавуун цүнх", en: "Tote bag" },
    description: { mn: "A-JET-ийн тэмдэгтэй цагаан даавуун цүнх. Дэлгэрэнгүй мэдээллийг удахгүй нэмнэ.", en: "A white canvas tote bag with the A-JET mark. Full details coming soon." },
  },
  {
    id: "default-umbrella", slug: "umbrella", imageKey: "/img/shop/umbrella.webp", priceMinor: null, currency: "MNT", stock: null, variants: [], published: true, placeholder: true, sortOrder: 50,
    name: { mn: "Шүхэр", en: "Umbrella" },
    description: { mn: "A-JET-ийн тэмдэгтэй хар хөх шүхэр. Дэлгэрэнгүй мэдээллийг удахгүй нэмнэ.", en: "A navy umbrella with the A-JET mark. Full details coming soon." },
  },
];

export const priceLabel = (product: Pick<ShopProduct, "priceMinor" | "currency">, locale: Locale): string =>
  product.priceMinor === null
    ? (pageText[locale].shopPrice.priceOnRequest)
    : formatMinorAmount(product.priceMinor, product.currency, locale);

export const inStock = (product: Pick<ShopProduct, "stock">): boolean => product.stock === null || product.stock > 0;

export const shopText = withZh({
  mn: {
    title: "Мерч", kicker: "A-JET Лоунж", buy: "Бүтээгдэхүүн үзэх",
    intro: "A-JET-ийн малгай, дурсгалын зүйлс. Захиалга өгөх бол манай багтай утсаар холбогдоно уу.",
    empty: "Одоогоор бүтээгдэхүүн байхгүй байна.", back: "Бүх бүтээгдэхүүн",
    placeholderNote: "Үнэ, дэлгэрэнгүй мэдээллийг удахгүй нийтэлнэ.", outOfStock: "Дууссан", order: "Захиалга өгөх бол холбогдоно уу",
  },
  en: {
    title: "Merch", kicker: "A-JET Lounge", buy: "View the merch",
    intro: "Caps and keepsakes from A-JET. Please call our team to order.",
    empty: "There are no products yet.", back: "All products",
    placeholderNote: "Price and details are coming soon.", outOfStock: "Sold out", order: "Get in touch to order",
  },
} as const);

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("shop", shopText);
