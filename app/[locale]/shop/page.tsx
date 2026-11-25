import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CartLink, ProductImage } from "@/components/shop/ShopClient";
import { isLocale } from "@/lib/i18n";
import { withSeo } from "@/lib/seo";
import { getShopProducts } from "@/lib/shop";
import { inStock, priceLabel, shopText } from "@/lib/shop-types";

async function baseMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: shopText[locale].title, description: shopText[locale].intro };
}

export default async function Shop({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = shopText[locale];
  const products = await getShopProducts();
  return (
    <>
      <header className="pagehead">
        <div className="wrap">
          <p className="eyebrow">{t.kicker}</p>
          <h1>{t.title}</h1>
          <p className="lede">{t.intro}</p>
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
                    <span className="shop-card__name">{product.name[locale]}</span>
                    <span className="shop-card__price">{inStock(product) ? priceLabel(product, locale) : t.outOfStock}</span>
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
