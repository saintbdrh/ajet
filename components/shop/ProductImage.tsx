import type { Locale } from "@/lib/i18n";
import { mediaUrl } from "@/lib/media";
import type { ShopProduct } from "@/lib/shop-types";
import { loc } from "@/lib/zh";

/** The product photo, or a calm neutral tile with the first letter of the name until the company supplies photos. */
export default function ProductImage({ product, locale, className = "" }: { product: ShopProduct; locale: Locale; className?: string }) {
  const name = loc(product.name, locale);
  return product.imageKey
    ? <img className={`shop-image ${className}`} src={mediaUrl(product.imageKey)} alt={name} width="800" height="800" loading="lazy" />
    : <div className={`shop-image shop-image--empty ${className}`} role="img" aria-label={name}><span aria-hidden="true">{name.slice(0, 1)}</span></div>;
}
