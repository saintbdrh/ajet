"use client";

import { useEffect, useState, type FormEvent } from "react";
import ImagePicker from "@/components/ImagePicker";
import type { Locale } from "@/lib/i18n";
import { mediaUrl } from "@/lib/media";
import { minorToMajor } from "@/lib/money";
import { priceLabel, type ShopProduct } from "@/lib/shop-types";

// The admin Shop screen (owners and content editors): the products of the Merch shop (/shop and the home page carousel). Add,
// change, hide, reorder and delete products; set the price (empty: "price on request"), stock (empty: not tracked) and options
// such as sizes. Orders arrive on the Inbox screen.

type L = { mn: string; en: string };
type Draft = {
  slug: string; name: L; description: L; imageKey: string; price: string; stock: string;
  variants: { id: string; label: L }[]; published: boolean; placeholder: boolean;
};

const words = {
  mn: {
    title: "Дэлгүүр", intro: "Merch дэлгүүрийн бараа (/shop болон нүүр хуудасны карусель). Захиалга «Захиалга, санал» цэсэнд ирнэ.",
    add: "Шинэ бараа", loading: "Ачаалж байна…", empty: "Бараа алга. «Шинэ бараа» дээр дарж нэмнэ үү.",
    colName: "Бараа", colPrice: "Үнэ", colState: "Төлөв", shown: "Харагдана", hidden: "Нуусан", edit: "Засах", up: "Дээш", down: "Доош",
    newTitle: "Шинэ бараа", editTitle: "Бараа засах", photo: "Зураг", mn: "монгол", en: "англи",
    name: "Нэр", description: "Тайлбар", slug: "Вэб хаяг", slugHint: "/shop/… хаягийн сүүл хэсэг: жижиг латин үсэг, тоо, зураас.",
    price: "Үнэ (₮)", priceHint: "Хоосон бол «Үнийг лавлана уу» гэж харагдана.", stock: "Үлдэгдэл", stockHint: "Хоосон бол үлдэгдэл хянахгүй.",
    variants: "Сонголт (хэмжээ, өнгө)", option: "Сонголт", addOption: "Сонголт нэмэх", remove: "Хасах",
    publish: "Сайтад харуулах", placeholder: "«Үнэ, дэлгэрэнгүй мэдээлэл удахгүй» гэсэн тэмдэглэл харуулах",
    save: "Хадгалах", saving: "Хадгалж байна…", cancel: "Болих", delete: "Устгах",
    confirmDelete: "Энэ барааг устгах уу? Өмнөх захиалгууд хэвээр үлдэнэ (аудитын бүртгэлд хуулбар үлдэнэ).",
    saved: "Хадгаллаа. Сайт шинэчлэгдлээ.", deleted: "Барааг устгалаа.", ordered: "Дарааллыг хадгаллаа.", view: "Харах",
  },
  en: {
    title: "Shop", intro: "The Merch shop's products (/shop and the home page carousel). Orders arrive on the Inbox screen.",
    add: "New product", loading: "Loading…", empty: "No products. Press “New product” to add one.",
    colName: "Product", colPrice: "Price", colState: "State", shown: "Shown", hidden: "Hidden", edit: "Edit", up: "Up", down: "Down",
    newTitle: "New product", editTitle: "Edit product", photo: "Photo", mn: "Mongolian", en: "English",
    name: "Name", description: "Description", slug: "Web address", slugHint: "The end of /shop/…: small letters, digits and dashes.",
    price: "Price (₮)", priceHint: "Empty shows “Price on request”.", stock: "Stock", stockHint: "Empty: stock is not tracked.",
    variants: "Options (size, colour)", option: "Option", addOption: "Add an option", remove: "Remove",
    publish: "Show on the site", placeholder: "Show the note “Price and details are coming soon”",
    save: "Save", saving: "Saving…", cancel: "Cancel", delete: "Delete",
    confirmDelete: "Delete this product? Past orders stay as they are (a copy stays in the audit log).",
    saved: "Saved. The site is updated.", deleted: "The product was deleted.", ordered: "Order saved.", view: "View",
  },
};

const blank: Draft = { slug: "", name: { mn: "", en: "" }, description: { mn: "", en: "" }, imageKey: "", price: "", stock: "", variants: [], published: true, placeholder: false };
const draftOf = (product: ShopProduct): Draft => ({
  slug: product.slug, name: product.name, description: product.description, imageKey: product.imageKey,
  price: product.priceMinor === null ? "" : String(minorToMajor(product.priceMinor, product.currency)),
  stock: product.stock === null ? "" : String(product.stock), variants: product.variants, published: product.published, placeholder: product.placeholder,
});
/** A web-address piece from English text ("Summer Cap" → "summer-cap"). */
const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
const move = <T,>(list: T[], from: number, to: number): T[] => {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

export default function ShopAdmin({ locale }: { locale: Locale }) {
  const w = words[locale];
  const [items, setItems] = useState<ShopProduct[] | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(blank);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let current = true;
    fetch("/api/admin/shop-products", { cache: "no-store" })
      .then((response) => response.json() as Promise<{ ok?: boolean; error?: string; items?: ShopProduct[] }>)
      .then((value) => { if (!current) return; if (value.ok && value.items) setItems(value.items); else setError(value.error ?? "Request failed."); })
      .catch((cause) => { if (current) setError(cause instanceof Error ? cause.message : String(cause)); });
    return () => { current = false; };
  }, []);

  async function send(url: string, method: string, body: unknown, done: string) {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(url, { method, headers: { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
      const value = await response.json() as { ok?: boolean; error?: string; items?: ShopProduct[] };
      if (!response.ok || !value.ok || !value.items) throw new Error(value.error ?? "Request failed.");
      setItems(value.items); setNotice(done);
      return true;
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); return false; } finally { setBusy(false); }
  }

  function open(product: ShopProduct | null) {
    setError(""); setNotice("");
    setEditing(product ? product.id : "new");
    setDraft(product ? draftOf(product) : blank);
  }
  const set = (patch: Partial<Draft>) => setDraft((current) => ({ ...current, ...patch }));

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    // A saved option keeps its id (carts in visitors' browsers refer to it); a new one gets one from its English label.
    const used = new Set<string>();
    const variants = draft.variants.map((variant, index) => {
      let id = variant.id || slugify(variant.label.en).slice(0, 36) || `option-${index + 1}`;
      if (used.has(id)) id = `${id.slice(0, 36)}-${index + 1}`;
      used.add(id);
      return { id, label: variant.label };
    });
    const body = { ...draft, variants, stock: draft.stock.trim() === "" ? null : Number(draft.stock) };
    const ok = editing === "new"
      ? await send("/api/admin/shop-products", "POST", body, w.saved)
      : await send(`/api/admin/shop-products/${editing}`, "PATCH", body, w.saved);
    if (ok) setEditing(null);
  }
  async function remove() {
    if (!editing || editing === "new" || !window.confirm(w.confirmDelete)) return;
    if (await send(`/api/admin/shop-products/${editing}`, "DELETE", undefined, w.deleted)) setEditing(null);
  }
  async function reorder(from: number, to: number) {
    if (!items) return;
    await send("/api/admin/shop-products", "PUT", { order: move(items.map((item) => item.id), from, to) }, w.ordered);
  }

  return (
    <section className="admin-panel admin-users admin-blog admin-services admin-shop">
      <div className="admin-panel-heading">
        <div><h2>{w.title}</h2><p>{w.intro}</p></div>
        {!editing && <button className="btn" type="button" onClick={() => open(null)}>{w.add}</button>}
      </div>
      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {notice && <p className="admin-alert success" role="status">{notice}</p>}

      {editing ? (
        <form className="admin-form" onSubmit={save}>
          <h3>{editing === "new" ? w.newTitle : w.editTitle}</h3>
          <div>
            <p className="admin-blog__label">{w.photo}</p>
            <ImagePicker locale={locale} imageKey={draft.imageKey || null} focalX={50} focalY={50} altMn={draft.name.mn} altEn={draft.name.en} aspectRatio={1}
              onChange={(value) => set({ imageKey: value.imageKey ?? "" })} />
          </div>
          <div className="admin-pair">
            <label>{w.name} <small>({w.mn})</small><input required maxLength={120} value={draft.name.mn} onChange={(event) => set({ name: { ...draft.name, mn: event.target.value } })} /></label>
            <label>{w.name} <small>({w.en})</small><input required maxLength={120} value={draft.name.en}
              onChange={(event) => set({ name: { ...draft.name, en: event.target.value }, ...(editing === "new" ? { slug: slugify(event.target.value) } : {}) })} /></label>
          </div>
          <div className="admin-pair">
            <label>{w.description} <small>({w.mn})</small><textarea rows={5} maxLength={2000} value={draft.description.mn} onChange={(event) => set({ description: { ...draft.description, mn: event.target.value } })} /></label>
            <label>{w.description} <small>({w.en})</small><textarea rows={5} maxLength={2000} value={draft.description.en} onChange={(event) => set({ description: { ...draft.description, en: event.target.value } })} /></label>
          </div>
          <div className="admin-pair">
            <label>{w.price} <small>{w.priceHint}</small><input inputMode="decimal" pattern="\d+(\.\d+)?" value={draft.price} onChange={(event) => set({ price: event.target.value.replace(/[\s,₮]/g, "") })} /></label>
            <label>{w.stock} <small>{w.stockHint}</small><input type="number" min={0} step={1} value={draft.stock} onChange={(event) => set({ stock: event.target.value })} /></label>
          </div>
          <label>{w.slug} <small>{w.slugHint}</small><input required maxLength={60} pattern="[a-z0-9][a-z0-9\-]*" value={draft.slug} onChange={(event) => set({ slug: event.target.value.toLowerCase() })} /></label>

          <fieldset className="admin-fieldset">
            <legend>{w.variants}</legend>
            <div className="admin-rows">
              {draft.variants.map((variant, index) => (
                <div className="admin-rows__row" key={index}>
                  <div className="admin-pair">
                    <label>{w.option} <small>({w.mn})</small><input required maxLength={60} value={variant.label.mn}
                      onChange={(event) => set({ variants: draft.variants.map((item, i) => (i === index ? { ...item, label: { ...item.label, mn: event.target.value } } : item)) })} /></label>
                    <label>{w.option} <small>({w.en})</small><input required maxLength={60} value={variant.label.en}
                      onChange={(event) => set({ variants: draft.variants.map((item, i) => (i === index ? { ...item, label: { ...item.label, en: event.target.value } } : item)) })} /></label>
                  </div>
                  <div className="admin-rows__tools">
                    <button type="button" className="admin-link" aria-label={w.up} disabled={index === 0} onClick={() => set({ variants: move(draft.variants, index, index - 1) })}>↑</button>
                    <button type="button" className="admin-link" aria-label={w.down} disabled={index === draft.variants.length - 1} onClick={() => set({ variants: move(draft.variants, index, index + 1) })}>↓</button>
                    <button type="button" className="admin-link admin-blog__remove" onClick={() => set({ variants: draft.variants.filter((_, i) => i !== index) })}>{w.remove}</button>
                  </div>
                </div>
              ))}
              {draft.variants.length < 12 && <button type="button" className="admin-link" onClick={() => set({ variants: [...draft.variants, { id: "", label: { mn: "", en: "" } }] })}>+ {w.addOption}</button>}
            </div>
          </fieldset>

          <label className="admin-tag-picker__option"><input type="checkbox" checked={draft.published} onChange={(event) => set({ published: event.target.checked })} /> {w.publish}</label>
          <label className="admin-tag-picker__option"><input type="checkbox" checked={draft.placeholder} onChange={(event) => set({ placeholder: event.target.checked })} /> {w.placeholder}</label>
          <div className="admin-blog__actions">
            <button className="btn" type="submit" disabled={busy}>{busy ? w.saving : w.save}</button>
            <button className="admin-link" type="button" disabled={busy} onClick={() => setEditing(null)}>{w.cancel}</button>
            {editing !== "new" && <button className="admin-link admin-blog__remove" type="button" disabled={busy} onClick={remove}>{w.delete}</button>}
          </div>
        </form>
      ) : items === null ? (
        !error && <div className="admin-empty">{w.loading}</div>
      ) : items.length === 0 ? (
        <div className="admin-empty">{w.empty}</div>
      ) : (
        <div className="admin-table-wrap"><table className="admin-table">
          <thead><tr><th>{w.colName}</th><th>{w.colPrice}</th><th>{w.colState}</th><th /></tr></thead>
          <tbody>
            {items.map((product, index) => (
              <tr key={product.id}>
                <td data-label={w.colName}>
                  <span className="admin-services__name">
                    {product.imageKey ? <img src={mediaUrl(product.imageKey)} alt="" width="48" height="36" loading="lazy" /> : null}
                    <strong>{product.name[locale]}</strong>
                  </span>
                </td>
                <td data-label={w.colPrice}>{priceLabel(product, locale)}</td>
                <td data-label={w.colState}><span className={`admin-state${product.published ? " is-live" : ""}`}>{product.published ? w.shown : w.hidden}</span></td>
                <td><div className="admin-services__tools">
                  <button className="admin-link" type="button" aria-label={w.up} disabled={busy || index === 0} onClick={() => reorder(index, index - 1)}>↑</button>
                  <button className="admin-link" type="button" aria-label={w.down} disabled={busy || index === items.length - 1} onClick={() => reorder(index, index + 1)}>↓</button>
                  {product.published && <a className="admin-link" href={`/${locale}/shop/${product.slug}`} target="_blank" rel="noopener">{w.view}</a>}
                  <button className="admin-link" type="button" onClick={() => open(product)}>{w.edit}</button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
    </section>
  );
}
