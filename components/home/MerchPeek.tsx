"use client";

import Link from "next/link";
import { useRef, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { growClose, growOpen } from "@/lib/grow-open";
import { useSwipeClose } from "@/lib/swipe-close";

// The home page's merch. Pressing a product grows it into a window over the blurred page, as the blog stories do (lib/grow-open.ts),
// so nobody leaves the home page for it (client, 22 December 2026). A modified click or a no-script visit still opens its own page.

export type PeekProduct = {
  id: string; href: string; name: string; image: string | null; price: string | null; description: string; variants: string;
};

export default function MerchPeek({ products, labels }: {
  products: PeekProduct[];
  labels: { close: string; order: string; orderHref: string };
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useSwipeClose(dialog, "close");
  const [shown, setShown] = useState<PeekProduct | null>(null);
  const close = () => growClose(dialog.current);

  function peek(product: PeekProduct, event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    growOpen(dialog.current, event.currentTarget.closest("li"), () => flushSync(() => setShown(product)));
  }

  return (
    <>
      <ul className="nd-blog-cards nd-blog-cards--three">
        {products.map((product) => (
          <li key={product.id} className="nd-blog-card">
            {product.image && <img src={product.image} alt="" loading="lazy" decoding="async" />}
            <div><h3><Link className="nd-stretch" href={product.href} data-ajet-open="" onClick={(event) => peek(product, event)}>{product.name}</Link></h3>
              {product.price && <p className="shop-card__price">{product.price}</p>}</div>
          </li>
        ))}
      </ul>
      <dialog ref={dialog} className="booking-dialog service-dialog blog-peek" aria-labelledby="merch-peek-title"
        onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
        {shown && (
          <div className="booking-dialog__inner">
            {shown.image && <div className="service-dialog__photo merch-photo"><img src={shown.image} alt={shown.name} decoding="async" /></div>}
            <div className="booking-dialog__head">
              <h2 id="merch-peek-title">{shown.name}</h2>
              <button type="button" className="booking-dialog__close" aria-label={labels.close} onClick={close}>×</button>
            </div>
            {shown.price && <p className="sr-facts">{shown.price}</p>}
            <div className="blog-peek__text">
              {shown.description && <p>{shown.description}</p>}
              {shown.variants && <p>{shown.variants}</p>}
            </div>
            <a className="nd-button nd-button--small" href={labels.orderHref} onClick={close}>{labels.order}</a>
          </div>
        )}
      </dialog>
    </>
  );
}
