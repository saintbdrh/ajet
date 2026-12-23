"use client";

import { useRef, useState } from "react";
import { useAutoSlide } from "@/lib/use-auto-slide";
import ProductImage from "@/components/shop/ProductImage";
import type { Locale } from "@/lib/i18n";
import { inStock, priceLabel, shopText, type ShopProduct } from "@/lib/shop-types";
import { pageText } from "@/lib/text/page-text";
import { loc } from "@/lib/zh";

/**
 * The shop on the home page: the products in one row that slides sideways (touch, trackpad, or the arrow keys once the row has focus),
 * so more products can be added later without changing the layout. The scrollbar is hidden. Pressing a product opens its details
 * underneath; pressing it again, or another product, changes or closes them. There is no cart: the details give the number to call
 * to order, as a button. The name and price sit on the photo (client, December 2026).
 */
export default function ShopCarousel({ products, locale, phone }: { products: ShopProduct[]; locale: Locale; phone: { label: string; href: string } | null }) {
  const t = shopText[locale];
  const [openId, setOpenId] = useState<string | null>(null);
  const current = products.find((product) => product.id === openId) ?? null;
  const track = useRef<HTMLUListElement>(null);
  // Slides on its own when the row is wider than the screen; waits while a product's details are open.
  useAutoSlide(track, { paused: openId !== null });
  const callText = pageText[locale].shop.toOrderCall;
  return (
    <div className="shop-carousel">
      <ul ref={track} className="shop-track slide-track" tabIndex={0} aria-label={t.title}>
        {products.map((product) => (
          <li key={product.id} className="shop-slide">
            <button
              type="button"
              className={`shop-card${openId === product.id ? " is-open" : ""}`}
              aria-expanded={openId === product.id}
              aria-controls="shop-details"
              onClick={() => setOpenId(openId === product.id ? null : product.id)}
            >
              <ProductImage product={product} locale={locale} />
              <span className="shop-card__body">
                <span className="shop-card__name">{loc(product.name, locale)}</span>
                <span className="shop-card__price">{inStock(product) ? priceLabel(product, locale) : t.outOfStock}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div id="shop-details" className={`shop-details${current ? " is-open" : ""}`} role="region" aria-live="polite" aria-label={loc(current?.name, locale) ?? t.title}>
        <div className="shop-details__inner">
          {current && (
            <div className="shop-details__body">
              <h3>{loc(current.name, locale)}</h3>
              <p className="shop-details__price">{inStock(current) ? priceLabel(current, locale) : t.outOfStock}</p>
              {loc(current.description, locale) && <p>{loc(current.description, locale)}</p>}
              {current.variants.length > 0 && <p className="shop-note">{current.variants.map((variant) => loc(variant.label, locale)).join(" · ")}</p>}
              {current.placeholder && <p className="shop-note">{t.placeholderNote}</p>}
              {phone && <p className="shop-details__call">{callText} <a className="fig-button fig-button--outline" href={phone.href}>{phone.label}</a></p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
