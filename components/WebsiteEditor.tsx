"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import AdminHistory from "@/components/AdminHistory";
import HomeCardForm from "@/components/HomeCardForm";
import { listLabel } from "@/components/editor/strings";
import { adminText, type AdminCopyKey } from "@/lib/admin-dictionary";
import { apiRequest } from "@/lib/api-client";
import { isHomeCardId, type HomeCard, type HomeCardContent, type HomeCardList } from "@/lib/home-cards";
import type { TextLocale } from "@/lib/i18n";
import { homeSectionIds, moveItem, type HomeSectionId } from "@/lib/layout-order";
import { pageName } from "@/lib/page-names";
import { sitemapPaths } from "@/lib/sitemap-paths";

// The website editor inside the admin: the real page in a frame with the on-site editor switched on (click a text or a
// photo to change it, then Publish in the page's own toolbar), a page list, phone/tablet/desktop widths, and a Sections
// panel: drag a section (or use its arrows) to change the order, switch it off to hide it, Edit to open the screen that
// holds its content, and History to put an earlier arrangement back. Popular Destinations and the figures also take cards of their own
// (Add card, then Edit or Remove on the card's row; lib/home-cards.ts). Each change applies to the live site straight away;
// hidden items stay visible here (faded) so they can be shown again.

type Device = "desktop" | "tablet" | "phone";
type Item = { id: string; label: string };
type List = { scope: string; items: Item[] };

const widths: Record<Device, string> = { desktop: "100%", tablet: "820px", phone: "390px" };
const pagePaths = [...sitemapPaths, "/quote"] as string[];

const words = {
  mn: {
    title: "Вэбсайт засварлагч", intro: "Хуудсыг шууд энд засна: текст эсвэл зураг дээр дарж өөрчлөөд, хуудасны доод талын самбараас \"Нийтлэх\" дарна. Баруун талд хэсгүүдийн дарааллыг өөрчилж, нууна.",
    pages: "Хуудсууд", sections: "Хэсгүүд",
    noSections: "Энэ хуудсанд нуух боломжтой хэсэг алга. Текст, зургийг хуудсан дээр засна.", reload: "↻ Шинэчлэх", newTab: "Шинэ цонхонд нээх ↗",
    devices: { desktop: "Компьютер", tablet: "Таблет", phone: "Утас" } as Record<Device, string>, language: "Хэл", loading: "Хуудсыг ачаалж байна…",
    home: "Нүүр", frameTitle: "Засварлах хуудас",
  },
  en: {
    title: "Website editor", intro: "Edit pages right here: click a text or photo to change it, then press Publish in the bar at the bottom of the page. Arrange or hide sections on the right.",
    pages: "Pages", sections: "Sections",
    noSections: "This page has no sections that can be hidden. Edit its text and photos on the page.", reload: "↻ Reload", newTab: "Open in a new tab ↗",
    devices: { desktop: "Desktop", tablet: "Tablet", phone: "Phone" } as Record<Device, string>, language: "Language", loading: "Loading the page…",
    home: "Home", frameTitle: "Page being edited",
  },
};

// The preview needs the edit-mode cookie (set by /api/edit-mode for a signed-in editor) and ?adminPreview=1, which is
// what allows this admin page to frame it (next.config.ts). Both are required; neither grants any access by itself.
const previewUrl = (lang: string, path: string) => `/api/edit-mode?to=${encodeURIComponent(`/${lang}${path}?adminPreview=1`)}`;

/** Names for sections that have no heading of their own on the page. */
const sectionNames: Record<string, Record<TextLocale, string>> = {
  facts: { mn: "Тоон баримтын зурвас", en: "Key facts strip" },
};

/** The lists that take cards staff add, by their layout scope. */
const cardLists: Record<string, HomeCardList> = { "home.destinations": "destinations", "home.stats": "stats", "fleet.highlights": "highlights" };
/** The open card form: a new card for a list (`id` null) or an added card. */
type CardForm = { list: HomeCardList; id: string | null; content: HomeCardContent[HomeCardList] | null };

const isHomeSection = (id: string): id is HomeSectionId => (homeSectionIds as readonly string[]).includes(id);

/** The admin screen that holds each home section's content (the Weather band has none: it is live data). */
const homeSectionScreens: Record<HomeSectionId, string | null> = {
  stats: "content", fleet: "aircraft", destinations: "content", services: "services", helipads: "routes",
  blog: "blog", partners: "blog", lounge: "content", merch: "shop", weather: null,
};

/** Lists the frame's arrangeable lists and their items (the same markers the on-site editor uses). */
function readLists(doc: Document, lang: TextLocale): List[] {
  return Array.from(doc.querySelectorAll<HTMLElement>("[data-ajet-list]")).map((list) => ({
    scope: list.getAttribute("data-ajet-list") ?? "",
    items: Array.from(list.querySelectorAll<HTMLElement>("[data-ajet-item]"))
      .filter((item) => item.parentElement?.closest("[data-ajet-list]") === list)
      .map((item) => {
        // `data-ajet-label`: a name for items without a heading (the figures).
        const heading = (item.getAttribute("data-ajet-label") ?? item.querySelector("h1, h2, h3, h4")?.textContent)?.replace(/\s+/g, " ").trim() ?? "";
        const id = item.getAttribute("data-ajet-item") ?? "";
        // The home page's sections always use their admin names: some have no heading, and a heading can be any text.
        if (list.getAttribute("data-ajet-list") === "home.sections" && isHomeSection(id)) return { id, label: adminText(lang, `homeSection_${id}` as AdminCopyKey) };
        return { id, label: heading ? (heading.length > 56 ? `${heading.slice(0, 55)}…` : heading) : (sectionNames[id]?.[lang] ?? id) };
      }).filter((item) => item.id),
  })).filter((list) => list.scope && list.items.length);
}

export default function WebsiteEditor({ locale, onOpenScreen }: { locale: TextLocale; onOpenScreen?: (screen: string) => void }) {
  const w = words[locale];
  const frame = useRef<HTMLIFrameElement>(null);
  const [path, setPath] = useState("");
  const [lang, setLang] = useState<TextLocale>(locale);
  const [device, setDevice] = useState<Device>("desktop");
  const [src, setSrc] = useState(() => previewUrl(locale, ""));
  const [loading, setLoading] = useState(true);
  const [lists, setLists] = useState<List[]>([]);
  // The lists as the page in the frame shows them (the saved order); `lists` may be ahead of it while a section is dragged or saved.
  const [rendered, setRendered] = useState<List[]>([]);
  const [hidden, setHidden] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [dragging, setDragging] = useState<{ scope: string; id: string } | null>(null);
  const [historyKey, setHistoryKey] = useState(0);
  const dropped = useRef(false);
  const [cards, setCards] = useState<HomeCard[]>([]);
  const [cardForm, setCardForm] = useState<CardForm | null>(null);

  const loadCards = useCallback(async () => {
    try {
      const value = await apiRequest<{ cards?: HomeCard[] }>("/api/admin/home-cards", undefined, { cache: "no-store" });
      setCards(value.cards ?? []);
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); }
  }, []);
  useEffect(() => { void Promise.resolve().then(loadCards); }, [loadCards]);

  const loadHidden = useCallback(async () => {
    try {
      const value = await apiRequest<{ hidden?: Record<string, string[]> }>("/api/admin/layout/visibility", undefined, { cache: "no-store" });
      setHidden(value.hidden ?? {});
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); }
  }, []);
  useEffect(() => {
    // The first read of what is hidden, from the server (setState happens after the request, not during the effect).
    void Promise.resolve().then(loadHidden);
  }, [loadHidden]);

  // Each load gets a new number, so pressing Reload on the same page loads it again.
  const loads = useRef(0);
  // `keepNotice`: a reload after a save keeps its "Saved" message.
  const open = (nextLang: TextLocale, nextPath: string, keepNotice = false) => {
    setLoading(true); setLists([]); setRendered([]); setCardForm(null); if (!keepNotice) setNotice("");
    loads.current += 1;
    setSrc(`${previewUrl(nextLang, nextPath)}&n=${loads.current}`);
  };

  // Fade the hidden items inside the frame, so it is clear what visitors do not see.
  const paintHidden = useCallback((map: Record<string, string[]>) => {
    const doc = frame.current?.contentDocument;
    // Until the page has loaded, the frame holds an empty document with no <head>.
    if (!doc?.head) return;
    if (!doc.getElementById("ajet-admin-preview-style")) {
      const style = doc.createElement("style");
      style.id = "ajet-admin-preview-style";
      style.textContent = "[data-ajet-hidden]{opacity:.32;outline:2px dashed #a04024;outline-offset:-2px}";
      doc.head.appendChild(style);
    }
    for (const list of doc.querySelectorAll<HTMLElement>("[data-ajet-list]")) {
      const off = new Set(map[list.getAttribute("data-ajet-list") ?? ""] ?? []);
      for (const item of list.querySelectorAll<HTMLElement>("[data-ajet-item]")) {
        if (item.parentElement?.closest("[data-ajet-list]") !== list) continue;
        item.toggleAttribute("data-ajet-hidden", off.has(item.getAttribute("data-ajet-item") ?? ""));
      }
    }
  }, []);

  function onFrameLoad() {
    setLoading(false);
    const doc = frame.current?.contentDocument;
    if (!doc) return;
    const found = readLists(doc, locale);
    setLists(found); setRendered(found);
    paintHidden(hidden);
    // Links inside the frame keep the preview flag, so moving between pages stays inside the editor.
    doc.addEventListener("click", (event) => {
      const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank") return;
      const url = new URL(link.href, doc.baseURI);
      const match = url.origin === window.location.origin ? /^\/(mn|en)(\/.*)?$/.exec(url.pathname) : null;
      if (!match) return;
      event.preventDefault();
      const nextLang = match[1] as TextLocale;
      const nextPath = (match[2] ?? "").replace(/\/$/, "");
      setLang(nextLang); setPath(nextPath); open(nextLang, nextPath);
    }, true);
  }

  useEffect(() => { paintHidden(hidden); }, [hidden, paintHidden]);

  async function toggle(scope: string, id: string, visible: boolean) {
    const current = hidden[scope] ?? [];
    const next = visible ? current.filter((item) => item !== id) : [...current, id];
    setBusy(true); setError(""); setNotice("");
    try {
      const value = await apiRequest<{ hidden?: string[] }>("/api/admin/layout/visibility", { method: "PUT", body: JSON.stringify({ scope, hidden: next }) });
      setHidden({ ...hidden, [scope]: value.hidden ?? next });
      setNotice(adminText(locale, visible ? "sectionShownSaved" : "sectionHiddenSaved"));
      setHistoryKey((key) => key + 1);
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); } finally { setBusy(false); }
  }

  /** Saves a list's new order, shows it in the panel at once and reloads the page in the frame to show it there. */
  async function arrange(scope: string, ids: string[]) {
    const list = rendered.find((item) => item.scope === scope);
    if (!list) return;
    if (ids.join() === list.items.map((item) => item.id).join()) { setLists(rendered); return; }
    setLists(rendered.map((item) => item.scope === scope ? { ...item, items: ids.map((id) => item.items.find((entry) => entry.id === id)!) } : item));
    setBusy(true); setError(""); setNotice("");
    try {
      await apiRequest("/api/admin/layout", { method: "PUT", body: JSON.stringify({ lists: { [scope]: ids } }) });
      setNotice(adminText(locale, "sectionOrderSaved"));
      setHistoryKey((key) => key + 1);
      open(lang, path, true);
    } catch (cause) {
      setLists(rendered);
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally { setBusy(false); }
  }

  const ids = (list: List) => list.items.map((item) => item.id);

  /** Adds or saves a card, or removes it (`content` null), then reloads the page in the frame to show it. */
  async function saveCard(form: CardForm, content: HomeCardContent[HomeCardList] | null) {
    if (!content && !window.confirm(adminText(locale, "cardConfirmRemove"))) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const value = await apiRequest<{ cards?: HomeCard[] }>(form.id ? `/api/admin/home-cards/${form.id}` : "/api/admin/home-cards", {
        method: !form.id ? "POST" : content ? "PUT" : "DELETE",
        body: content ? JSON.stringify(form.id ? { content } : { list: form.list, content }) : undefined,
      });
      setCards(value.cards ?? []);
      setNotice(adminText(locale, content ? "cardSaved" : "cardRemoved"));
      setHistoryKey((key) => key + 1);
      open(lang, path, true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); } finally { setBusy(false); }
  }

  return (
    <section className="admin-panel admin-users admin-site-editor">
      <div className="admin-panel-heading"><div><h2>{w.title}</h2><p>{w.intro}</p></div></div>
      <div className="admin-site-editor__bar">
        <div className="admin-filter-chips" role="group" aria-label={w.language}>
          {(["mn", "en"] as const).map((value) => (
            <button key={value} type="button" aria-pressed={lang === value} className={lang === value ? "is-active" : undefined} onClick={() => { setLang(value); open(value, path); }}>{value === "mn" ? "МН" : "EN"}</button>
          ))}
        </div>
        <div className="admin-filter-chips" role="group">
          {(Object.keys(widths) as Device[]).map((value) => (
            <button key={value} type="button" aria-pressed={device === value} className={device === value ? "is-active" : undefined} onClick={() => setDevice(value)}>{w.devices[value]}</button>
          ))}
        </div>
        <button type="button" className="admin-link" onClick={() => open(lang, path)}>{w.reload}</button>
        <a className="admin-link" href={`/${lang}${path}`} target="_blank" rel="noreferrer">{w.newTab}</a>
      </div>
      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {notice && <p className="admin-alert success" role="status">{notice}</p>}
      <div className="admin-site-editor__layout">
        <nav className="admin-seo__pages" aria-label={w.pages}>
          <p className="admin-site-editor__heading">{w.pages}</p>
          <ul>
            {pagePaths.map((value) => (
              <li key={value || "home"}>
                <button type="button" aria-current={path === value ? "page" : undefined} onClick={() => { setPath(value); open(lang, value); }}>{pageName(locale, value)}</button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="admin-site-editor__stage">
          {loading && <div className="admin-site-editor__loading">{w.loading}</div>}
          <iframe ref={frame} key={src} src={src} title={w.frameTitle} onLoad={onFrameLoad} style={{ width: widths[device] }} />
        </div>
        <aside className="admin-site-editor__sections" aria-label={w.sections}>
          <p className="admin-site-editor__heading">{w.sections}</p>
          {lists.length === 0 ? <p><small>{w.noSections}</small></p> : <p><small>{adminText(locale, "sectionsIntro")}</small></p>}
          {lists.map((list) => (
            <div key={list.scope} className="admin-site-editor__list">
              <p className="admin-site-editor__legend">{listLabel(locale, list.scope)}</p>
              {list.scope === "home.sections" && <p><small>{adminText(locale, "sectionsFixed")}</small></p>}
              {/* The whole list takes the drop, gaps between rows included; letting go anywhere else puts the section back. */}
              <ol className="admin-section-list"
                onDragOver={(event) => { if (dragging?.scope === list.scope) event.preventDefault(); }}
                onDrop={(event) => {
                  if (!dragging || dragging.scope !== list.scope) return;
                  event.preventDefault();
                  // Saving reloads the frame and rebuilds the rows, so the dragged row may be gone before its dragend.
                  dropped.current = true;
                  setDragging(null);
                  void arrange(list.scope, ids(list));
                }}>
                {list.items.map((item, index) => {
                  const off = (hidden[list.scope] ?? []).includes(item.id);
                  const screen = list.scope === "home.sections" && isHomeSection(item.id) ? homeSectionScreens[item.id] : null;
                  const isDragged = dragging?.scope === list.scope && dragging.id === item.id;
                  return (
                    <li key={item.id} className={`admin-section-row${off ? " is-off" : ""}${isDragged ? " is-dragging" : ""}`}
                      draggable={!busy}
                      onDragStart={(event) => { dropped.current = false; event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", item.id); setDragging({ scope: list.scope, id: item.id }); }}
                      onDragOver={(event) => {
                        if (!dragging || dragging.scope !== list.scope) return;
                        event.preventDefault();
                        // Show the new place while dragging; it is saved on drop.
                        if (dragging.id !== item.id) setLists(lists.map((entry) => entry.scope === list.scope
                          ? { ...entry, items: moveItem(ids(entry), dragging.id, index).map((id) => entry.items.find((row) => row.id === id)!) } : entry));
                      }}
                      onDragEnd={() => {
                        setDragging(null);
                        // Let go outside the list: the section goes back to its place.
                        if (!dropped.current) setLists(rendered);
                        dropped.current = false;
                      }}>
                      <span className="admin-section-row__grip" aria-hidden="true" title={adminText(locale, "sectionDrag")}>⋮⋮</span>
                      <span className="admin-section-row__name">{item.label}{off && <span className="admin-tag">{adminText(locale, "sectionHidden")}</span>}</span>
                      <span className="admin-section-row__tools">
                        <button type="button" className="admin-icon-button" disabled={busy || index === 0} aria-label={`${adminText(locale, "sectionMoveUp")}: ${item.label}`}
                          onClick={() => void arrange(list.scope, moveItem(ids(list), item.id, index - 1))}>↑</button>
                        <button type="button" className="admin-icon-button" disabled={busy || index === list.items.length - 1} aria-label={`${adminText(locale, "sectionMoveDown")}: ${item.label}`}
                          onClick={() => void arrange(list.scope, moveItem(ids(list), item.id, index + 1))}>↓</button>
                        <label className="admin-switch" title={adminText(locale, "sectionShow")}>
                          <input type="checkbox" role="switch" checked={!off} disabled={busy} aria-label={`${adminText(locale, "sectionShow")}: ${item.label}`}
                            onChange={(event) => void toggle(list.scope, item.id, event.target.checked)} />
                          <span aria-hidden="true" />
                        </label>
                        {screen && onOpenScreen && <button type="button" className="admin-link" onClick={() => onOpenScreen(screen)}>{adminText(locale, "sectionEdit")}</button>}
                        {cardLists[list.scope] && isHomeCardId(item.id) && (
                          <button type="button" className="admin-link" disabled={busy}
                            onClick={() => setCardForm({ list: cardLists[list.scope], id: item.id, content: cards.find((card) => card.id === item.id)?.content ?? null })}>
                            {adminText(locale, "cardEdit")}
                          </button>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ol>
              {cardLists[list.scope] && (cardForm?.list === cardLists[list.scope] ? (
                <HomeCardForm key={cardForm.id ?? "new"} locale={locale} list={cardForm.list} content={cardForm.content} busy={busy}
                  onSave={(content) => void saveCard(cardForm, content)} onCancel={() => setCardForm(null)}
                  onRemove={cardForm.id ? () => void saveCard(cardForm, null) : undefined} />
              ) : (
                <>
                  <p><small>{adminText(locale, "cardBuiltInHint")}</small></p>
                  <button type="button" className="admin-link" disabled={busy} onClick={() => setCardForm({ list: cardLists[list.scope], id: null, content: null })}>
                    + {adminText(locale, list.scope === "home.destinations" ? "cardAdd" : "statAdd")}
                  </button>
                </>
              ))}
              <AdminHistory key={`${list.scope}-${historyKey}`} entityType="layout" entityId={list.scope} locale={locale}
                onRestored={() => { setNotice(adminText(locale, "sectionRestored")); setHistoryKey((key) => key + 1); void loadHidden(); open(lang, path, true); }} />
            </div>
          ))}
          {lists.some((list) => cardLists[list.scope]) && (
            <AdminHistory key={`cards-${historyKey}`} entityType="card" entityId="*" locale={locale} label={adminText(locale, "cardHistory")}
              onRestored={() => { setNotice(adminText(locale, "sectionRestored")); setHistoryKey((key) => key + 1); void loadCards(); open(lang, path, true); }} />
          )}
        </aside>
      </div>
    </section>
  );
}
