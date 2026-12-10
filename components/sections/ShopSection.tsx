import Link from "next/link";
import ShopCarousel from "@/components/shop/ShopCarousel";
import { getSiteText } from "@/lib/content";
import type { Locale } from "@/lib/i18n";
import { contactPhones } from "@/lib/phone";
import { getShopProducts } from "@/lib/shop";
import { shopText } from "@/lib/shop-types";
import RollLabel from "@/components/RollLabel";

// Merch (client brief 8.2), inside the A-Jet Lounge section: the products in a row that slides sideways; pressing one opens its
// details underneath, with the number to call. "Shop the merch" opens the merch pages, where visitors view the products, choose
// options and quantity, and send an order from the cart (the team confirms price and delivery; there is no online payment yet).
// It keeps the #shop anchor so older links still land here.
export default async function ShopSection({ locale }: { locale: Locale }) {
  const t = shopText[locale];
  const [products, cms] = await Promise.all([getShopProducts(), getSiteText(locale)]);
  const phone = contactPhones(cms.contactPhone)[0];
  return (
    <div id="shop" className="lounge-merch" aria-labelledby="shop-title">
      <div className="lounge-merch__head">
        <h3 id="shop-title" className="fig-title">{cms.shopTitle}</h3>
        <Link className="fig-button fig-button--light" href={`/${locale}/shop`}><RollLabel>{cms.shopBuyButton}</RollLabel></Link>
      </div>
      {products.length === 0 ? <p className="note">{t.empty}</p> : <ShopCarousel products={products} locale={locale} phone={phone ?? null} />}
    </div>
  );
}
