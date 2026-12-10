import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CartView } from "@/components/shop/ShopClient";
import { isLocale } from "@/lib/i18n";
import { getSiteText } from "@/lib/content";
import { getShopProducts } from "@/lib/shop";
import { shopText } from "@/lib/shop-types";

// The cart is personal and has nothing to index.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function ShopCart({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = shopText[locale];
  const [products, cms] = await Promise.all([getShopProducts(), getSiteText(locale)]);
  return (
    <>
      <header className="pagehead">
        <div className="wrap">
          <p className="eyebrow"><Link href={`/${locale}/shop`}>{t.back}</Link></p>
          <h1>{t.cart}</h1>
        </div>
      </header>
      <section className="section">
        <div className="wrap">
          <CartView locale={locale} products={products} copy={{ checkoutIntro: cms.shopCheckoutIntro, successTitle: cms.shopSuccessTitle, successBody: cms.shopSuccessBody }} />
        </div>
      </section>
    </>
  );
}
