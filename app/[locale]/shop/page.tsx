import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CartLink, ProductImage } from "@/components/shop/ShopClient";
import { isLocale } from "@/lib/i18n";
import { withSeo } from "@/lib/seo";
import { getSiteText } from "@/lib/content";
import { getShopProducts } from "@/lib/shop";
import { inStock, priceLabel, shopText } from "@/lib/shop-types";

async function baseMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const cms = await getSiteText(locale);
  return { title: cms.shopTitle, description: cms.shopIntro };
}

export default async function Shop({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = shopText[locale];
  const [products, cms] = await Promise.all([getShopProducts(), getSiteText(locale)]);
  return (
    <>
      <header className="pagehead">
        <div className="wrap">
          <p className="eyebrow">{cms.shopKicker}</p>
          <h1>{cms.shopTitle}</h1>
          <p className="lede">{cms.shopIntro}</p>
          <CartLink locale={locale} />
        </div>
      </header>
      <section className="section">
        <div className="wrap">
          {products.length === 0 ? <p className="note">{t.empty}</p> : (
            <ul className="shop-grid">
              {products.map((product) => (
                <li key={product.id}>
                  <Link className="shop-card" href={`/${locale}/shop/${product.slug}`}>
                    <ProductImage product={product} locale={locale} />
                    <span className="shop-card__body">
                      <span className="shop-card__name">{product.name[locale]}</span>
                      <span className="shop-card__price">{inStock(product) ? priceLabel(product, locale) : t.outOfStock}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale } = await props.params;
  return withSeo(locale, "/shop", await baseMetadata(props));
}
