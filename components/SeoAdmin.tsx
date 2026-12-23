"use client";

import { useCallback, useEffect, useState } from "react";
import type { TextLocale } from "@/lib/i18n";
import { pageName } from "@/lib/page-names";

// Search titles and descriptions per page: what Google and link previews show. The page's current title and description
// are read from the live page, so staff see what they would replace; blank keeps the page's own text.

type Saved = { path: string; locale: "mn" | "en"; title: string; description: string; updated_by: string; updated_at: string };
type Live = { title: string; description: string };

const words = {
  mn: {
    title: "Хайлтын тохиргоо (SEO)", intro: "Хуудас бүрийн Google болон холбоос хуваалцахад харагдах гарчиг, тайлбар. Хоосон үлдээвэл хуудасны өөрийн текстийг ашиглана.",
    page: "Хуудас", language: "Хэл", current: "Одоогийн", newTitle: "Гарчиг", newDescription: "Тайлбар", save: "Хадгалах", saving: "Хадгалж байна…", saved: "Хадгаллаа. Хуудас шинэчлэгдлээ.",
    reset: "Хуудасны өөрийн текст рүү буцаах", preview: "Google-д ингэж харагдана", custom: "Өөрчилсөн", loading: "Ачаалж байна…",
    titleHint: "50–60 тэмдэгт хамгийн тохиромжтой", descriptionHint: "120–160 тэмдэгт хамгийн тохиромжтой", home: "Нүүр",
    note: "Сайтын хаягийг сервер дээр тохируулаагүй үед хайлтын системд индексжүүлэхгүй, гэхдээ гарчиг одоо ч хөтөч дээр харагдана.",
  },
  en: {
    title: "Search (SEO)", intro: "The title and description each page shows on Google and when a link is shared. Leave blank to use the page's own text.",
    page: "Page", language: "Language", current: "Now", newTitle: "Title", newDescription: "Description", save: "Save", saving: "Saving…", saved: "Saved. The page is updated.",
    reset: "Go back to the page's own text", preview: "How it looks on Google", custom: "Changed", loading: "Loading…",
    titleHint: "50–60 characters works best", descriptionHint: "120–160 characters works best", home: "Home",
    note: "Until the site address is set on the server, search engines are told not to index the site, but the title already shows in the browser.",
  },
};

async function readLive(locale: string, path: string): Promise<Live> {
  const html = await fetch(`/${locale}${path}`, { cache: "no-store" }).then((response) => response.text());
  const doc = new DOMParser().parseFromString(html, "text/html");
  return { title: doc.title, description: doc.querySelector('meta[name="description"]')?.getAttribute("content") ?? "" };
}

export default function SeoAdmin({ locale }: { locale: TextLocale }) {
  const w = words[locale];
  const [paths, setPaths] = useState<string[]>([]);
  const [saved, setSaved] = useState<Saved[]>([]);
  const [path, setPath] = useState("");
  const [lang, setLang] = useState<"mn" | "en">(locale);
  const [draft, setDraft] = useState({ title: "", description: "" });
  const [live, setLive] = useState<Live | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const response = await fetch("/api/admin/seo", { cache: "no-store" });
    const value = await response.json() as { ok?: boolean; error?: string; paths?: string[]; items?: Saved[] };
    if (!response.ok || !value.ok) throw new Error(value.error ?? "Request failed.");
    setPaths(value.paths ?? []); setSaved(value.items ?? []);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => { load().catch((cause) => setError(cause instanceof Error ? cause.message : String(cause))); }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  // Picking a page or language fills the form with what is saved and reads the live page.
  useEffect(() => {
    let current = true;
    const row = saved.find((item) => item.path === path && item.locale === lang);
    const timer = setTimeout(() => { if (current) { setDraft({ title: row?.title ?? "", description: row?.description ?? "" }); setLive(null); } }, 0);
    readLive(lang, path).then((value) => { if (current) setLive(value); }).catch(() => {});
    return () => { current = false; clearTimeout(timer); };
  }, [path, lang, saved]);

  async function save(next = draft) {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/seo", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ path, locale: lang, ...next }) });
      const value = await response.json() as { ok?: boolean; error?: string };
      if (!response.ok || !value.ok) throw new Error(value.error ?? "Request failed.");
      await load(); setNotice(w.saved);
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); } finally { setBusy(false); }
  }

  const label = (value: string) => pageName(locale, value);
  const shownTitle = draft.title ? `${draft.title} | A-JET` : live?.title ?? "";
  const shownDescription = draft.description || live?.description || "";

  return (
    <section className="admin-panel admin-users admin-seo">
      <div className="admin-panel-heading"><div><h2>{w.title}</h2><p>{w.intro}</p><p><small>{w.note}</small></p></div></div>
      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {notice && <p className="admin-alert success" role="status">{notice}</p>}
      <div className="admin-seo__layout">
        <ul className="admin-seo__pages" aria-label={w.page}>
          {paths.map((value) => (
            <li key={value || "home"}>
              <button type="button" aria-current={path === value ? "page" : undefined} onClick={() => { setPath(value); setNotice(""); }}>
                {label(value)}{saved.some((item) => item.path === value) && <span className="admin-tag">{w.custom}</span>}
              </button>
            </li>
          ))}
        </ul>
        <form className="admin-form" onSubmit={(event) => { event.preventDefault(); void save(); }}>
          <div className="admin-subtabs" role="tablist" aria-label={w.language}>
            {(["mn", "en"] as const).map((value) => (
              <button key={value} type="button" role="tab" aria-selected={lang === value} className={lang === value ? "btn" : "admin-link"} onClick={() => setLang(value)}>{value === "mn" ? "Монгол" : "English"}</button>
            ))}
          </div>
          <p><small>{w.current}: {live ? <><b>{live.title}</b> — {live.description}</> : w.loading}</small></p>
          <label>{w.newTitle} <small>({draft.title.length}/120 · {w.titleHint})</small>
            <input maxLength={120} value={draft.title} placeholder={live?.title.replace(/ \| A-JET.*$/, "") ?? ""} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
          </label>
          <label>{w.newDescription} <small>({draft.description.length}/320 · {w.descriptionHint})</small>
            <textarea rows={3} maxLength={320} value={draft.description} placeholder={live?.description ?? ""} onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
          </label>
          <div className="admin-seo__preview" aria-label={w.preview}>
            <small>{w.preview}</small>
            <span className="admin-seo__url">A-JET › {lang}{path.replaceAll("/", " › ")}</span>
            <strong>{shownTitle.length > 62 ? `${shownTitle.slice(0, 60)}…` : shownTitle}</strong>
            <p>{shownDescription.length > 162 ? `${shownDescription.slice(0, 160)}…` : shownDescription}</p>
          </div>
          <button className="btn" type="submit" disabled={busy}>{busy ? w.saving : w.save}</button>
          {saved.some((item) => item.path === path && item.locale === lang) && (
            <button type="button" className="admin-link" disabled={busy} onClick={() => { const blank = { title: "", description: "" }; setDraft(blank); void save(blank); }}>{w.reset}</button>
          )}
        </form>
      </div>
    </section>
  );
}
