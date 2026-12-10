"use client";

// The shop's interactive parts: the add-to-cart box on a product, the cart link, and the cart with the order-request form.
// An order is a REQUEST: nothing is paid and nothing is confirmed until the team answers (see lib/shop-types.ts).

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import RequestChallenge from "@/components/RequestChallenge";
import SubmitButton, { submitState } from "@/components/SubmitButton";
import { shake, SUCCESS_HOLD_MS } from "@/lib/motion";
import { addToCart, clearCart, removeFromCart, setQuantity, useCart } from "@/lib/cart-store";
import { mediaUrl } from "@/lib/media";
import { requestId } from "@/lib/request-id";
import { requestFeedback } from "@/lib/request-feedback";
import { inStock, maxQuantity, priceCart, priceLabel, shopText, type ShopProduct } from "@/lib/shop-types";
import { readTrip, saveTrip } from "@/lib/trip-memory";
import { formatMinorAmount } from "@/lib/money";
import type { Locale } from "@/lib/i18n";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/** The product photo, or a calm neutral tile with the first letter of the name until the company supplies photos. */
export function ProductImage({ product, locale, className = "" }: { product: ShopProduct; locale: Locale; className?: string }) {
  const name = product.name[locale];
  return product.imageKey
    ? <img className={`shop-image ${className}`} src={mediaUrl(product.imageKey)} alt={name} width="800" height="800" loading="lazy" />
    : <div className={`shop-image shop-image--empty ${className}`} role="img" aria-label={name}><span aria-hidden="true">{name.slice(0, 1)}</span></div>;
}

export function CartLink({ locale, href }: { locale: Locale; href?: string }) {
  const cart = useCart();
  const count = cart.reduce((sum, line) => sum + line.qty, 0);
  const t = shopText[locale];
  return <Link className="shop-cart-link" href={href ?? `/${locale}/shop/cart`}>{t.cart}{count > 0 && <span className="shop-cart-link__count" aria-label={` ${count}`}>{count}</span>}</Link>;
}

export function AddToCart({ product, locale }: { product: ShopProduct; locale: Locale }) {
  const t = shopText[locale];
  const [variant, setVariant] = useState(product.variants.length === 1 ? product.variants[0].id : "");
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [needsVariant, setNeedsVariant] = useState(false);
  const limit = maxQuantity(product);
  if (!inStock(product)) return <p className="shop-soldout">{t.outOfStock}</p>;

  function add() {
    if (product.variants.length > 0 && !variant) { setNeedsVariant(true); return; }
    addToCart(product.id, variant, qty, limit);
    setAdded(true);
  }
  return (
    <div className="shop-buy">
      {product.variants.length > 0 && (
        <label className="shop-field">
          <span>{t.variant}</span>
          <select value={variant} onChange={(event) => { setVariant(event.target.value); setNeedsVariant(false); setAdded(false); }} aria-invalid={needsVariant || undefined}>
            <option value="">{t.chooseVariant}</option>
            {product.variants.map((item) => <option key={item.id} value={item.id}>{item.label[locale]}</option>)}
          </select>
        </label>
      )}
      <label className="shop-field shop-field--qty">
        <span>{t.quantity}</span>
        <input type="number" inputMode="numeric" min={1} max={limit} value={qty} onChange={(event) => { setQty(Math.min(limit, Math.max(1, Math.trunc(Number(event.target.value)) || 1))); setAdded(false); }} />
      </label>
      {product.stock !== null && product.stock <= 5 && <p className="shop-note">{t.onlyLeft}: {product.stock}</p>}
      {needsVariant && <p className="shop-error" role="alert">{t.chooseVariant}</p>}
      <button className="fig-button fig-button--light" type="button" onClick={add}>{t.add}</button>
      <p className="shop-note" role="status">{added ? <>{t.added}. <Link href={`/${locale}/shop/cart`}>{t.viewCart}</Link></> : ""}</p>
    </div>
  );
}

/** `copy`: the checkout wording from the admin Text screen (Merch shop · Order request); the built-in wording without it. */
export function CartView({ locale, products, hideWhenEmpty = false, copy }: {
  locale: Locale; products: ShopProduct[]; hideWhenEmpty?: boolean; copy?: { checkoutIntro: string; successTitle: string; successBody: string };
}) {
  const t = { ...shopText[locale], ...copy };
  const cart = useCart();
  const totals = priceCart(cart, products);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");
  const [reference, setReference] = useState("");
  // The cart empties when the confirmation shows (after the button's "Sent"), or at once if the page is left before that.
  const pendingClear = useRef(false);
  useEffect(() => () => { if (pendingClear.current) clearCart(); }, []);
  const [attempt, setAttempt] = useState(0);
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "", note: "" });
  const idempotencyKey = useRef<string | null>(null);

  // Contact details the visitor already gave in this tab (request form, an earlier order) come back, once.
  useEffect(() => {
    const memory = readTrip();
    if (memory.name || memory.phone || memory.email) setForm((current) => ({ ...current, name: current.name || memory.name || "", phone: current.phone || memory.phone || "", email: current.email || memory.email || "" }));
  }, []);

  const update = (key: keyof typeof form, value: string) => { idempotencyKey.current = null; setForm((current) => ({ ...current, [key]: value })); };
  const dropped = cart.length - totals.lines.length;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending" || state === "sent" || totals.lines.length === 0) return;
    const data = new FormData(event.currentTarget);
    setState("sending");
    setMessage("");
    try {
      const response = await fetch("/api/shop/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: idempotencyKey.current ?? (idempotencyKey.current = requestId()),
          locale, ...form,
          lines: totals.lines.map((item) => item.line),
          website: data.get("website"),
          token: data.get("cf-turnstile-response") ?? undefined,
        }),
      });
      const result = (await response.json()) as { ok: boolean; id?: string; error?: string };
      if (response.ok && result.ok) {
        saveTrip({ name: form.name || undefined, phone: form.phone || undefined, email: form.email || undefined });
        setReference(result.id ?? "");
        pendingClear.current = true;
        setState("sent");
        window.setTimeout(() => { pendingClear.current = false; clearCart(); setState("ok"); }, SUCCESS_HOLD_MS);
        return;
      }
      setMessage(result.error === "items_changed" ? t.gone : result.error === "mixed_currency" ? t.mixed : requestFeedback(result.error, undefined, locale));
    } catch {
      setMessage(t.error);
    }
    idempotencyKey.current = null;
    setAttempt((value) => value + 1);
    setState("error");
  }

  if (state === "ok") {
    return (
      <div className="shop-done" role="status">
        <h2>{t.successTitle}</h2>
        <p>{t.reference}: <strong>{reference}</strong></p>
        <p>{t.successBody}</p>
        <Link className="fig-button fig-button--light" href={`/${locale}/shop`}>{t.back}</Link>
      </div>
    );
  }
  if (totals.lines.length === 0) {
    // In the one-page shop the cart only appears once something is in it.
    if (hideWhenEmpty) return null;
    return <div className="shop-done"><p>{t.cartEmpty}</p><Link className="fig-button fig-button--light" href={`/${locale}/shop`}>{t.back}</Link></div>;
  }

  return (
    <div className="shop-cart">
      {dropped > 0 && <p className="shop-note" role="status">{t.gone}</p>}
      <ul className="shop-lines">
        {totals.lines.map(({ line, product, unitMinor, lineMinor }) => {
          const variantLabel = product.variants.find((item) => item.id === line.variant)?.label[locale];
          return (
            <li key={`${line.productId}|${line.variant}`} className="shop-line">
              <ProductImage product={product} locale={locale} className="shop-line__image" />
              <div className="shop-line__main">
                <Link href={`/${locale}/shop/${product.slug}`}>{product.name[locale]}</Link>
                {variantLabel && <span className="shop-note">{variantLabel}</span>}
                <span className="shop-note">{unitMinor === null ? priceLabel(product, locale) : formatMinorAmount(unitMinor, product.currency, locale)}</span>
              </div>
              <label className="shop-field shop-field--qty">
                <span className="sr-only">{t.quantity}</span>
                <input type="number" inputMode="numeric" min={1} max={maxQuantity(product)} value={line.qty}
                  onChange={(event) => setQuantity(line.productId, line.variant, Math.min(maxQuantity(product), Math.max(1, Math.trunc(Number(event.target.value)) || 1)))} />
              </label>
              <span className="shop-line__total">{lineMinor === null ? "" : formatMinorAmount(lineMinor, product.currency, locale)}</span>
              <button type="button" className="shop-link-button" onClick={() => removeFromCart(line.productId, line.variant)}>{t.remove}</button>
            </li>
          );
        })}
      </ul>
      <p className="shop-total">
        {totals.totalMinor !== null && <span>{t.subtotal}: <strong>{formatMinorAmount(totals.totalMinor, totals.currency, locale)}</strong></span>}
        {totals.priceToConfirm && <span className="shop-note">{t.priceToConfirm}</span>}
      </p>

      <form className="shop-form" onSubmit={submit} onInvalidCapture={(event) => shake((event.target as HTMLElement).closest("label") ?? (event.target as HTMLElement))}>
        <h2>{t.checkout}</h2>
        <p className="shop-note">{t.checkoutIntro}</p>
        <label className="shop-field"><span>{t.name}</span><input name="name" required minLength={2} maxLength={80} autoComplete="name" value={form.name} onChange={(event) => update("name", event.target.value)} /></label>
        <label className="shop-field"><span>{t.phone}</span><input name="phone" type="tel" required pattern="[0-9+()\-\s]{6,30}" inputMode="tel" autoComplete="tel" value={form.phone} onChange={(event) => update("phone", event.target.value)} /></label>
        <label className="shop-field"><span>{t.email}</span><input name="email" type="email" maxLength={120} autoComplete="email" value={form.email} onChange={(event) => update("email", event.target.value)} /></label>
        <label className="shop-field"><span>{t.address}</span><input name="address" maxLength={400} autoComplete="street-address" value={form.address} onChange={(event) => update("address", event.target.value)} /></label>
        <label className="shop-field"><span>{t.note}</span><textarea name="note" rows={3} maxLength={1000} value={form.note} onChange={(event) => update("note", event.target.value)} /></label>
        {SITE_KEY && <RequestChallenge key={attempt} siteKey={SITE_KEY} />}
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp" />
        <p className="shop-error" aria-live="polite">{state === "error" ? message : ""}</p>
        <SubmitButton className="fig-button fig-button--light" state={submitState(state)} locale={locale} disabled={totals.mixedCurrency}>{t.send}</SubmitButton>
        {totals.mixedCurrency && <p className="shop-error" role="alert">{t.mixed}</p>}
      </form>
    </div>
  );
}
