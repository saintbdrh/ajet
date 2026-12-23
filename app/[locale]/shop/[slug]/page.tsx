import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductImage from "@/components/shop/ProductImage";
import { isLocale } from "@/lib/i18n";
import { withSeo } from "@/lib/seo";
import { getShopProduct } from "@/lib/shop";
import { inStock, priceLabel, shopText } from "@/lib/shop-types";
import { loc } from "@/lib/zh";

type Props = { params: Promise<{ locale: string; slug: string }> };

async function baseMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const product = await getShopProduct(slug);
  return product ? { title: loc(product.name, locale), description: loc(product.description, locale) } : {};
}

export default async function ShopProductPage({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const product = await getShopProduct(slug);
  if (!product) notFound();
  const t = shopText[locale];
  return (
    <>
      <header className="pagehead">
        <div className="wrap">
          <p className="eyebrow"><Link href={`/${locale}/shop`}>{t.back}</Link></p>
        </div>
      </header>
      <section className="section">
        <div className="wrap shop-product">
          <ProductImage product={product} locale={locale} className="shop-product__image" />
          <div className="shop-product__body">
            <h1>{loc(product.name, locale)}</h1>
            <p className="shop-product__price">{inStock(product) ? priceLabel(product, locale) : t.outOfStock}</p>
            {loc(product.description, locale) && <p className="shop-product__text">{loc(product.description, locale)}</p>}
            {product.variants.length > 0 && <p className="shop-note">{product.variants.map((variant) => loc(variant.label, locale)).join(" · ")}</p>}
            {product.placeholder && <p className="note">{t.placeholderNote}</p>}
          </div>
        </div>
      </section>
    </>
  );
}

export async function generateMetadata(props: Props) {
  const { locale, slug } = await props.params;
  return withSeo(locale, `/shop/${slug}`, await baseMetadata(props));
}
