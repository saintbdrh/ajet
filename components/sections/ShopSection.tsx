import ShopCarousel from "@/components/shop/ShopCarousel";
import { getSiteText } from "@/lib/content";
import type { Locale } from "@/lib/i18n";
import { contactPhones } from "@/lib/phone";
import { getShopProducts } from "@/lib/shop";
import { shopText } from "@/lib/shop-types";

// Section "Shop" of the home page: the products in a row that slides sideways; pressing one opens its details underneath, with the
// number to call to order (the first contact phone from the Text screen). No buttons, no cart: the cart and order-request pages still
// exist but are not linked from here.
export default async function ShopSection({ locale }: { locale: Locale }) {
  const t = shopText[locale];
  const [products, cms] = await Promise.all([getShopProducts(), getSiteText(locale)]);
  const phone = contactPhones(cms.contactPhone)[0];
  return (
    <section id="shop" className="fig-section onepage-section" aria-labelledby="shop-title">
      <div className="fig-wrap">
        <h2 id="shop-title" className="fig-title">{t.title}</h2>
        <p className="fig-lede fig-lede--wide">{t.intro}</p>
        {products.length === 0 ? <p className="note">{t.empty}</p> : <ShopCarousel products={products} locale={locale} phone={phone ?? null} />}
      </div>
    </section>
  );
}
