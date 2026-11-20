"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { listLabel } from "@/components/editor/strings";
import type { Locale } from "@/lib/i18n";
import { sitemapPaths } from "@/lib/sitemap-paths";

// The website editor inside the admin: the real page in a frame with the on-site editor switched on (click a text or a
// photo to change it, arrange cards, then Publish in the page's own toolbar), a page list, phone/tablet/desktop widths,
// and a Sections panel to hide or show sections and cards. Hiding applies to the live site straight away; hidden items
// stay visible here (faded) so they can be shown again.

type Device = "desktop" | "tablet" | "phone";
type Item = { id: string; label: string };
type List = { scope: string; items: Item[] };

const widths: Record<Device, string> = { desktop: "100%", tablet: "820px", phone: "390px" };
const pagePaths = [...sitemapPaths, "/quote"] as string[];

const words = {
  mn: {
    title: "Вэбсайт засварлагч", intro: "Хуудсыг шууд энд засна: текст эсвэл зураг дээр дарж өөрчлөөд, хуудасны доод талын самбараас \"Нийтлэх\" дарна. Баруун талд хэсгүүдийг нууж, харуулна.",
    pages: "Хуудсууд", sections: "Хэсгүүд", sectionsIntro: "Тэмдэглэгээг арилгавал тухайн хэсэг сайтаас шууд нуугдана. Энд бүдэг харагдсаар байна.",
    noSections: "Энэ хуудсанд нуух боломжтой хэсэг алга. Текст, зургийг хуудсан дээр засна.", reload: "↻ Шинэчлэх", newTab: "Шинэ цонхонд нээх ↗",
    devices: { desktop: "Компьютер", tablet: "Таблет", phone: "Утас" } as Record<Device, string>, language: "Хэл", loading: "Хуудсыг ачаалж байна…",
    saved: "Хадгаллаа. Сайт шинэчлэгдлээ.", hiddenTag: "нуусан", home: "Нүүр", frameTitle: "Засварлах хуудас",
    names: { "": "Нүүр", "/fleet": "Нисдэг тэрэг", "/services": "Үйлчилгээ", "/services/charter": "Үйлчилгээ — чартер", "/services/catering": "Үйлчилгээ — хоол", "/services/photography": "Үйлчилгээ — зураг авалт", "/services/transfers": "Үйлчилгээ — тээвэр", "/airport-express": "Нисэх буудлын экспресс", "/helipads": "Буух талбай", "/lounges": "Амралтын танхим", "/careers": "Ажлын байр", "/about": "Бидний тухай", "/safety": "Аюулгүй ажиллагаа", "/privacy": "Нууцлал", "/estimate": "Аялал төлөвлөх", "/faq": "Түгээмэл асуулт", "/quote": "Хүсэлт илгээх" } as Record<string, string>,
  },
  en: {
    title: "Website editor", intro: "Edit pages right here: click a text or photo to change it, then press Publish in the bar at the bottom of the page. Hide or show sections on the right.",
    pages: "Pages", sections: "Sections", sectionsIntro: "Untick a section to hide it from the live site straight away. It stays here, faded.",
    noSections: "This page has no sections that can be hidden. Edit its text and photos on the page.", reload: "↻ Reload", newTab: "Open in a new tab ↗",
    devices: { desktop: "Desktop", tablet: "Tablet", phone: "Phone" } as Record<Device, string>, language: "Language", loading: "Loading the page…",
    saved: "Saved. The site is updated.", hiddenTag: "hidden", home: "Home", frameTitle: "Page being edited",
    names: { "": "Home", "/fleet": "Fleet", "/services": "Services", "/services/charter": "Services — charter", "/services/catering": "Services — catering", "/services/photography": "Services — photography", "/services/transfers": "Services — transfers", "/airport-express": "Airport express", "/helipads": "Helipads", "/lounges": "Lounges", "/careers": "Careers", "/about": "About", "/safety": "Safety", "/privacy": "Privacy", "/estimate": "Plan a trip", "/faq": "FAQ", "/quote": "Request a flight" } as Record<string, string>,
  },
};

// The preview needs the edit-mode cookie (set by /api/edit-mode for a signed-in editor) and ?adminPreview=1, which is
// what allows this admin page to frame it (next.config.ts). Both are required; neither grants any access by itself.
const previewUrl = (lang: string, path: string) => `/api/edit-mode?to=${encodeURIComponent(`/${lang}${path}?adminPreview=1`)}`;

/** Lists the frame's arrangeable lists and their items (the same markers the on-site editor uses). */
function readLists(doc: Document): List[] {
  return Array.from(doc.querySelectorAll<HTMLElement>("[data-ajet-list]")).map((list) => ({
    scope: list.getAttribute("data-ajet-list") ?? "",
    items: Array.from(list.querySelectorAll<HTMLElement>("[data-ajet-item]"))
      .filter((item) => item.parentElement?.closest("[data-ajet-list]") === list)
      .map((item) => {
        const heading = item.querySelector("h1, h2, h3, h4")?.textContent?.replace(/\s+/g, " ").trim() ?? "";
        const id = item.getAttribute("data-ajet-item") ?? "";
        return { id, label: heading ? (heading.length > 56 ? `${heading.slice(0, 55)}…` : heading) : id };
      }).filter((item) => item.id),
  })).filter((list) => list.scope && list.items.length);
}

export default function WebsiteEditor({ locale }: { locale: Locale }) {
  const w = words[locale];
  const frame = useRef<HTMLIFrameElement>(null);
  const [path, setPath] = useState("");
  const [lang, setLang] = useState<Locale>(locale);
  const [device, setDevice] = useState<Device>("desktop");
  const [src, setSrc] = useState(() => previewUrl(locale, ""));
  const [loading, setLoading] = useState(true);
  const [lists, setLists] = useState<List[]>([]);
  const [hidden, setHidden] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let current = true;
    fetch("/api/admin/layout/visibility", { cache: "no-store" })
      .then((response) => response.json() as Promise<{ ok?: boolean; error?: string; hidden?: Record<string, string[]> }>)
      .then((value) => { if (current) { if (value.ok && value.hidden) setHidden(value.hidden); else setError(value.error ?? "Request failed."); } })
      .catch((cause) => { if (current) setError(cause instanceof Error ? cause.message : String(cause)); });
    return () => { current = false; };
  }, []);

  // Each load gets a new number, so pressing Reload on the same page loads it again.
  const loads = useRef(0);
  const open = (nextLang: Locale, nextPath: string) => {
    setLoading(true); setLists([]); setNotice("");
    loads.current += 1;
    setSrc(`${previewUrl(nextLang, nextPath)}&n=${loads.current}`);
  };

  // Fade the hidden items inside the frame, so it is clear what visitors do not see.
  const paintHidden = useCallback((map: Record<string, string[]>) => {
    const doc = frame.current?.contentDocument;
    if (!doc) return;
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
    setLists(readLists(doc));
    paintHidden(hidden);
    // Links inside the frame keep the preview flag, so moving between pages stays inside the editor.
    doc.addEventListener("click", (event) => {
      const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank") return;
      const url = new URL(link.href, doc.baseURI);
      const match = url.origin === window.location.origin ? /^\/(mn|en)(\/.*)?$/.exec(url.pathname) : null;
      if (!match) return;
      event.preventDefault();
      const nextLang = match[1] as Locale;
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
      const response = await fetch("/api/admin/layout/visibility", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ scope, hidden: next }) });
      const value = await response.json() as { ok?: boolean; error?: string; hidden?: string[] };
      if (!response.ok || !value.ok) throw new Error(value.error ?? "Request failed.");
      setHidden({ ...hidden, [scope]: value.hidden ?? next }); setNotice(w.saved);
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
                <button type="button" aria-current={path === value ? "page" : undefined} onClick={() => { setPath(value); open(lang, value); }}>{w.names[value] ?? value}</button>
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
          <p><small>{w.sectionsIntro}</small></p>
          {lists.length === 0 ? <p><small>{w.noSections}</small></p> : lists.map((list) => (
            <fieldset key={list.scope} className="admin-tag-picker admin-site-editor__list">
              <legend>{listLabel(locale, list.scope)}</legend>
              {list.items.map((item) => {
                const off = (hidden[list.scope] ?? []).includes(item.id);
                return (
                  <label key={item.id} className="admin-tag-picker__option">
                    <input type="checkbox" checked={!off} disabled={busy} onChange={(event) => void toggle(list.scope, item.id, event.target.checked)} />
                    <span>{item.label}{off && <span className="admin-tag"> {w.hiddenTag}</span>}</span>
                  </label>
                );
              })}
            </fieldset>
          ))}
        </aside>
      </div>
    </section>
  );
}
