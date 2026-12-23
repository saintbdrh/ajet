"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import ImagePicker from "@/components/ImagePicker";
import type { AdminService } from "@/lib/charter-services-store";
import { charterGroups, type CharterGroupId, type ServiceContent } from "@/lib/charter-services";
import { formatShortMoment } from "@/lib/format";
import type { TextLocale } from "@/lib/i18n";
import { isVideoKey, mediaUrl } from "@/lib/media";
import { imageTypes, optimizedImage, uploadFile } from "@/lib/media-upload";

// The admin Services screen (owners and content editors): the eight services of the home page's Services section and their pages
// (/services/<id>). Each one's name, short line, text, photo or film, photos, facts, lists and page text can be changed, the list
// reordered, and a service hidden. Reset brings back the built-in wording. The request form each service opens stays in code.

type L = { mn: string; en: string };
const words = {
  mn: {
    title: "Үйлчилгээ", intro: "Нүүр хуудасны «Бидний үйлчилгээ» картууд болон үйлчилгээ бүрийн хуудас. Дарааллыг сумаар өөрчилнө.",
    loading: "Ачаалж байна…", colName: "Үйлчилгээ", colGroup: "Бүлэг", colState: "Төлөв", shown: "Харагдана", hidden: "Нуусан",
    edited: "Засварласан", builtIn: "Анхны", edit: "Засах", up: "Дээш", down: "Доош", view: "Хуудсыг харах",
    editTitle: "Үйлчилгээ засах", lastSaved: "Сүүлд хадгалсан", mn: "монгол", en: "англи",
    card: "Карт", media: "Зураг эсвэл бичлэг", mediaHint: "Картанд босоо, хуудасны дээд хэсэгт өргөн харагдана. Бичлэг дуугүй, давталттай тоглоно.",
    name: "Нэр", group: "Бүлэг", tagline: "Богино мөр (карт дээр)", body: "Тайлбар", note: "Анхааруулга (юу амлахгүйг)",
    facts: "Товч мэдээлэл", factLabel: "Гарчиг", factValue: "Утга", addFact: "Мэдээлэл нэмэх",
    lists: "Жагсаалт", listLabel: "Жагсаалтын гарчиг", item: "Мөр", addItem: "Мөр нэмэх", addList: "Жагсаалт нэмэх",
    listsHint: "Нисэх буудлын шуурхай нислэг: эхний жагсаалт нь захиалгын маягтын нисэх буудлын талын сонголт. Хотын талын буух талбайнуудыг «Маршрут» дэлгэцийн буух талбайгаас авна, тиймээс энд бичсэн хоёр дахь жагсаалтын мөрүүд сайтад гарахгүй.",
    page: "Үйлчилгээний хуудас", heading: "Хуудасны гарчиг (хоосон бол нэр)", paragraphs: "Догол мөрүүд (хоосон бол тайлбар)", paragraph: "Догол мөр",
    addParagraph: "Догол мөр нэмэх", termsTitle: "Нөхцөлийн гарчиг", terms: "Нөхцөл", addTerm: "Нөхцөл нэмэх", partnerAbout: "Хамтрагчийн тухай",
    gallery: "Хуудасны зургууд", galleryAdd: "Зураг нэмэх", uploading: "Байршуулж байна…", remove: "Хасах", moveUp: "↑", moveDown: "↓",
    publish: "Сайтад харуулах", publishHint: "Нуусан үйлчилгээ нүүр хуудас, хөл хэсэгт харагдахгүй, хуудас нь нээгдэхгүй.",
    save: "Хадгалах", saving: "Хадгалж байна…", cancel: "Болих", reset: "Анхны хувилбар руу буцаах",
    confirmReset: "Энэ үйлчилгээний засварыг цуцалж анхны текст, зургийг сэргээх үү? (Аудитын бүртгэлд хуулбар үлдэнэ.)",
    saved: "Хадгаллаа. Сайт шинэчлэгдлээ.", resetDone: "Анхны хувилбарыг сэргээлээ.", ordered: "Дарааллыг хадгаллаа.",
  },
  en: {
    title: "Services", intro: "The “Our services” cards on the home page and each service's own page. Use the arrows to change the order.",
    loading: "Loading…", colName: "Service", colGroup: "Group", colState: "State", shown: "Shown", hidden: "Hidden",
    edited: "Edited", builtIn: "Built-in", edit: "Edit", up: "Up", down: "Down", view: "View page",
    editTitle: "Edit service", lastSaved: "Last saved", mn: "Mongolian", en: "English",
    card: "Card", media: "Photo or film", mediaHint: "Tall on the card, wide at the top of the page. A film plays muted and looped.",
    name: "Name", group: "Group", tagline: "Short line (on the card)", body: "Description", note: "Note (what is not promised)",
    facts: "At a glance", factLabel: "Label", factValue: "Value", addFact: "Add a fact",
    lists: "Lists", listLabel: "List title", item: "Line", addItem: "Add a line", addList: "Add a list",
    listsHint: "Airport Express: the first list is the airport-side choice in its request form. The city-side helipads come from the landing sites on the Routes screen, so the lines of the second list here are not shown on the site.",
    page: "Service page", heading: "Page heading (empty: the name)", paragraphs: "Paragraphs (empty: the description)", paragraph: "Paragraph",
    addParagraph: "Add a paragraph", termsTitle: "Terms title", terms: "Terms", addTerm: "Add a term", partnerAbout: "About the partner",
    gallery: "Photos on the page", galleryAdd: "Add a photo", uploading: "Uploading…", remove: "Remove", moveUp: "↑", moveDown: "↓",
    publish: "Show on the site", publishHint: "A hidden service is left off the home page and footer, and its page does not open.",
    save: "Save", saving: "Saving…", cancel: "Cancel", reset: "Back to the built-in version",
    confirmReset: "Drop the changes to this service and bring back the built-in text and photos? (A copy stays in the audit log.)",
    saved: "Saved. The site is updated.", resetDone: "The built-in version is back.", ordered: "Order saved.",
  },
};
type Words = (typeof words)["mn"];

const blank: L = { mn: "", en: "" };
const move = <T,>(list: T[], from: number, to: number): T[] => {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

/** One text in both languages, side by side. */
function Pair({ w, label, value, onChange, multiline = false, required = false, max = 500 }: {
  w: Words; label: string; value: L; onChange: (value: L) => void; multiline?: boolean; required?: boolean; max?: number;
}) {
  const input = (lang: "mn" | "en") => multiline
    ? <textarea rows={4} required={required} maxLength={max} value={value[lang]} onChange={(event) => onChange({ ...value, [lang]: event.target.value })} />
    : <input required={required} maxLength={max} value={value[lang]} onChange={(event) => onChange({ ...value, [lang]: event.target.value })} />;
  return (
    <div className="admin-pair">
      <label>{label} <small>({w.mn})</small>{input("mn")}</label>
      <label>{label} <small>({w.en})</small>{input("en")}</label>
    </div>
  );
}

/** Rows that can be added, removed and moved; each row's own fields come from `render`. */
function Rows<T>({ w, items, onChange, make, addLabel, render, max }: {
  w: Words; items: T[]; onChange: (items: T[]) => void; make: () => T; addLabel: string; max: number;
  render: (item: T, set: (item: T) => void, index: number) => ReactNode;
}) {
  return (
    <div className="admin-rows">
      {items.map((item, index) => (
        <div className="admin-rows__row" key={index}>
          <div className="admin-rows__fields">{render(item, (next) => onChange(items.map((current, i) => (i === index ? next : current))), index)}</div>
          <div className="admin-rows__tools">
            <button type="button" className="admin-link" aria-label={w.up} disabled={index === 0} onClick={() => onChange(move(items, index, index - 1))}>{w.moveUp}</button>
            <button type="button" className="admin-link" aria-label={w.down} disabled={index === items.length - 1} onClick={() => onChange(move(items, index, index + 1))}>{w.moveDown}</button>
            <button type="button" className="admin-link admin-blog__remove" onClick={() => onChange(items.filter((_, i) => i !== index))}>{w.remove}</button>
          </div>
        </div>
      ))}
      {items.length < max && <button type="button" className="admin-link" onClick={() => onChange([...items, make()])}>+ {addLabel}</button>}
    </div>
  );
}

export default function ServicesAdmin({ locale }: { locale: TextLocale }) {
  const w = words[locale];
  const [items, setItems] = useState<AdminService[] | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<ServiceContent | null>(null);
  const [published, setPublished] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    let current = true;
    fetch("/api/admin/services", { cache: "no-store" })
      .then((response) => response.json() as Promise<{ ok?: boolean; error?: string; items?: AdminService[] }>)
      .then((value) => { if (!current) return; if (value.ok && value.items) setItems(value.items); else setError(value.error ?? "Request failed."); })
      .catch((cause) => { if (current) setError(cause instanceof Error ? cause.message : String(cause)); });
    return () => { current = false; };
  }, []);

  async function send(url: string, method: string, body: unknown, done: string) {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(url, { method, headers: { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
      const value = await response.json() as { ok?: boolean; error?: string; items?: AdminService[] };
      if (!response.ok || !value.ok || !value.items) throw new Error(value.error ?? "Request failed.");
      setItems(value.items); setNotice(done);
      return true;
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); return false; } finally { setBusy(false); }
  }

  function open(item: AdminService) {
    setError(""); setNotice("");
    setEditing(item.id); setDraft(structuredClone(item.content)); setPublished(item.published);
  }
  const set = (patch: Partial<ServiceContent>) => setDraft((current) => (current ? { ...current, ...patch } : current));
  const setDetails = (patch: Partial<ServiceContent["details"]>) => setDraft((current) => (current ? { ...current, details: { ...current.details, ...patch } } : current));

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!editing || !draft) return;
    if (await send(`/api/admin/services/${editing}`, "PUT", { content: draft, published }, w.saved)) setEditing(null);
  }
  async function reset() {
    if (!editing || !window.confirm(w.confirmReset)) return;
    if (await send(`/api/admin/services/${editing}`, "DELETE", undefined, w.resetDone)) setEditing(null);
  }
  /** Uploads one photo for the page's gallery (made web-sized first) and adds it at the end. */
  async function addPhoto(file: File | undefined) {
    if (!file) return;
    setUploading(true); setError("");
    try {
      const optimized = await optimizedImage(file);
      const key = await uploadFile(optimized.file, { width: optimized.width, height: optimized.height, durationMs: null });
      setDraft((current) => (current ? { ...current, gallery: [...current.gallery, key] } : current));
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); } finally { setUploading(false); }
  }
  async function reorder(from: number, to: number) {
    if (!items) return;
    await send("/api/admin/services", "PUT", { order: move(items.map((item) => item.id), from, to) }, w.ordered);
  }

  const groupName = (id: CharterGroupId) => charterGroups.find((group) => group.id === id)?.title[locale] ?? id;
  const item = items?.find((service) => service.id === editing);

  return (
    <section className="admin-panel admin-users admin-blog admin-services">
      <div className="admin-panel-heading"><div><h2>{w.title}</h2><p>{w.intro}</p></div></div>
      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {notice && <p className="admin-alert success" role="status">{notice}</p>}

      {editing && draft && item ? (
        <form className="admin-form" onSubmit={save}>
          <h3>{w.editTitle}: {draft.title[locale] || item.builtIn.title[locale]}</h3>
          {item.updatedAt && item.updatedBy && <p><small>{w.lastSaved}: {item.updatedBy} · {formatShortMoment(item.updatedAt, locale)}</small></p>}

          <fieldset className="admin-fieldset">
            <legend>{w.card}</legend>
            <div>
              <p className="admin-blog__label">{w.media}</p>
              <p><small>{w.mediaHint}</small></p>
              <ImagePicker locale={locale} allowVideo aspectRatio={3 / 4}
                imageKey={draft.video ?? draft.image} posterKey={draft.video ? draft.image : null}
                focalX={draft.focalX} focalY={draft.focalY} altMn={draft.imageAlt.mn} altEn={draft.imageAlt.en}
                onChange={(value) => {
                  const video = value.imageKey && isVideoKey(value.imageKey) ? value.imageKey : null;
                  const image = video ? value.posterKey : value.imageKey;
                  set({ video, image: image ?? draft.image, focalX: value.focalX, focalY: value.focalY, imageAlt: { mn: value.altMn, en: value.altEn } });
                }} />
            </div>
            <Pair w={w} label={w.name} value={draft.title} required max={120} onChange={(title) => set({ title })} />
            <label>{w.group}
              <select value={draft.group} onChange={(event) => set({ group: event.target.value as CharterGroupId })}>
                {charterGroups.map((group) => <option key={group.id} value={group.id}>{group.title[locale]}</option>)}
              </select>
            </label>
            <Pair w={w} label={w.tagline} value={draft.tagline} required max={240} onChange={(tagline) => set({ tagline })} />
            <Pair w={w} label={w.body} value={draft.body} required multiline max={1500} onChange={(body) => set({ body })} />
          </fieldset>

          <fieldset className="admin-fieldset">
            <legend>{w.facts}</legend>
            <Rows w={w} items={draft.facts} max={10} addLabel={w.addFact} make={() => ({ label: { ...blank }, value: { ...blank } })} onChange={(facts) => set({ facts })}
              render={(fact, update) => (<>
                <Pair w={w} label={w.factLabel} value={fact.label} required max={80} onChange={(label) => update({ ...fact, label })} />
                <Pair w={w} label={w.factValue} value={fact.value} required max={200} onChange={(value) => update({ ...fact, value })} />
              </>)} />
            <Pair w={w} label={w.note} value={draft.note} multiline max={800} onChange={(note) => set({ note })} />
          </fieldset>

          <fieldset className="admin-fieldset">
            <legend>{w.lists}</legend>
            {item.id === "airport-express" && <p><small>{w.listsHint}</small></p>}
            <Rows w={w} items={draft.groups} max={4} addLabel={w.addList} make={() => ({ label: { ...blank }, items: [] })} onChange={(groups) => set({ groups })}
              render={(list, update) => (<>
                <Pair w={w} label={w.listLabel} value={list.label} required max={100} onChange={(label) => update({ ...list, label })} />
                <Rows w={w} items={list.items} max={24} addLabel={w.addItem} make={() => ({ ...blank })} onChange={(lines) => update({ ...list, items: lines })}
                  render={(line, setLine) => <Pair w={w} label={w.item} value={line} required max={200} onChange={setLine} />} />
              </>)} />
          </fieldset>

          <fieldset className="admin-fieldset">
            <legend>{w.page}</legend>
            <Pair w={w} label={w.heading} value={draft.details.heading} max={200} onChange={(heading) => setDetails({ heading })} />
            <p className="admin-blog__label">{w.paragraphs}</p>
            <Rows w={w} items={draft.details.paragraphs} max={10} addLabel={w.addParagraph} make={() => ({ ...blank })} onChange={(paragraphs) => setDetails({ paragraphs })}
              render={(paragraph, update) => <Pair w={w} label={w.paragraph} value={paragraph} required multiline max={2500} onChange={update} />} />
            <Pair w={w} label={w.termsTitle} value={draft.details.listTitle} max={120} onChange={(listTitle) => setDetails({ listTitle })} />
            <p className="admin-blog__label">{w.terms}</p>
            <Rows w={w} items={draft.details.list} max={16} addLabel={w.addTerm} make={() => ({ ...blank })} onChange={(list) => setDetails({ list })}
              render={(term, update) => <Pair w={w} label={w.item} value={term} required max={500} onChange={update} />} />
            <Pair w={w} label={w.partnerAbout} value={draft.details.partnerAbout} multiline max={800} onChange={(partnerAbout) => setDetails({ partnerAbout })} />

            <p className="admin-blog__label">{w.gallery}</p>
            <div className="admin-gallery">
              {draft.gallery.map((key, index) => (
                <figure key={key}>
                  <img src={mediaUrl(key)} alt="" loading="lazy" />
                  <figcaption>
                    <button type="button" className="admin-link" aria-label={w.up} disabled={index === 0} onClick={() => set({ gallery: move(draft.gallery, index, index - 1) })}>←</button>
                    <button type="button" className="admin-link" aria-label={w.down} disabled={index === draft.gallery.length - 1} onClick={() => set({ gallery: move(draft.gallery, index, index + 1) })}>→</button>
                    <button type="button" className="admin-link admin-blog__remove" onClick={() => set({ gallery: draft.gallery.filter((_, i) => i !== index) })}>{w.remove}</button>
                  </figcaption>
                </figure>
              ))}
            </div>
            {draft.gallery.length < 12 && (
              <label className="admin-link admin-gallery__add">
                + {uploading ? w.uploading : w.galleryAdd}
                <input type="file" accept={imageTypes.join(",")} hidden disabled={uploading} onChange={(event) => { addPhoto(event.target.files?.[0]); event.target.value = ""; }} />
              </label>
            )}
          </fieldset>

          <label className="admin-tag-picker__option"><input type="checkbox" checked={published} onChange={(event) => setPublished(event.target.checked)} /> {w.publish}</label>
          {!published && <p><small>{w.publishHint}</small></p>}
          <div className="admin-blog__actions">
            <button className="btn" type="submit" disabled={busy}>{busy ? w.saving : w.save}</button>
            <button className="admin-link" type="button" disabled={busy} onClick={() => setEditing(null)}>{w.cancel}</button>
            {item.edited && <button className="admin-link admin-blog__remove" type="button" disabled={busy} onClick={reset}>{w.reset}</button>}
          </div>
        </form>
      ) : items === null ? (
        !error && <div className="admin-empty">{w.loading}</div>
      ) : (
        <div className="admin-table-wrap"><table className="admin-table">
          <thead><tr><th>{w.colName}</th><th>{w.colGroup}</th><th>{w.colState}</th><th /></tr></thead>
          <tbody>
            {items.map((service, index) => (
              <tr key={service.id}>
                <td data-label={w.colName}>
                  <span className="admin-services__name">
                    <img src={mediaUrl(service.content.image)} alt="" width="48" height="36" loading="lazy" />
                    <strong>{service.content.title[locale]}</strong>
                  </span>
                </td>
                <td data-label={w.colGroup}>{groupName(service.content.group)}</td>
                <td data-label={w.colState}>
                  <span className={`admin-state${service.published ? " is-live" : ""}`}>{service.published ? w.shown : w.hidden}</span>
                  {" "}<small>{service.edited ? w.edited : w.builtIn}</small>
                </td>
                <td><div className="admin-services__tools">
                  <button className="admin-link" type="button" aria-label={w.up} disabled={busy || index === 0} onClick={() => reorder(index, index - 1)}>{w.moveUp}</button>
                  <button className="admin-link" type="button" aria-label={w.down} disabled={busy || index === items.length - 1} onClick={() => reorder(index, index + 1)}>{w.moveDown}</button>
                  <a className="admin-link" href={`/${locale}/services/${service.id}`} target="_blank" rel="noopener">{w.view}</a>
                  <button className="admin-link" type="button" onClick={() => open(service)}>{w.edit}</button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
    </section>
  );
}
