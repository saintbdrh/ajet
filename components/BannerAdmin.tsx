"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/i18n";
import type { SiteBanner } from "@/lib/site-banner";

// The announcement banner: a short message in both languages shown at the bottom of every public page while it is on
// (and between its start and end, if set). Visitors can close it; changing the text shows it to them again.

const words = {
  mn: {
    title: "Зарлал", intro: "Нийтийн бүх хуудасны доод хэсэгт гарах богино мэдэгдэл (жишээ нь цаг агаар, баярын цагийн хуваарь). Зочин хааж болно; текстийг өөрчлөхөд дахин харагдана.",
    active: "Сайтад харуулах", textMn: "Текст (монгол)", textEn: "Текст (англи)", link: "Холбоос (заавал биш)", linkHint: "Сайтын хуудас (/mn/quote) эсвэл https:// хаяг",
    linkMn: "Холбоосын текст (монгол)", linkEn: "Холбоосын текст (англи)", starts: "Эхлэх (заавал биш)", ends: "Дуусах (заавал биш)",
    save: "Хадгалах", saving: "Хадгалж байна…", saved: "Хадгаллаа. Сайт шинэчлэгдлээ.", preview: "Урьдчилан харах", loading: "Ачаалж байна…",
    stateOn: "Одоо сайтад харагдаж байна", stateOff: "Сайтад харагдахгүй байна", stateWaiting: "Эхлэх хугацааг хүлээж байна", stateEnded: "Хугацаа дууссан", lastSaved: "Сүүлд хадгалсан",
  },
  en: {
    title: "Announcement", intro: "A short message at the bottom of every public page (for example weather or holiday hours). Visitors can close it; changing the text shows it to them again.",
    active: "Show on the site", textMn: "Text (Mongolian)", textEn: "Text (English)", link: "Link (optional)", linkHint: "A site page (/mn/quote) or an https:// address",
    linkMn: "Link text (Mongolian)", linkEn: "Link text (English)", starts: "Starts (optional)", ends: "Ends (optional)",
    save: "Save", saving: "Saving…", saved: "Saved. The site is updated.", preview: "Preview", loading: "Loading…",
    stateOn: "Showing on the site now", stateOff: "Not showing on the site", stateWaiting: "Waiting for its start time", stateEnded: "Its end time has passed", lastSaved: "Last saved",
  },
};

// <input type="datetime-local"> works in local time without a zone; the database keeps an exact moment.
const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};
const fromLocalInput = (value: string) => value ? new Date(value).toISOString() : null;

type Draft = Omit<SiteBanner, "startsAt" | "endsAt" | "updatedBy" | "updatedAt"> & { startsAt: string; endsAt: string };

export default function BannerAdmin({ locale }: { locale: Locale }) {
  const w = words[locale];
  const [saved, setSaved] = useState<SiteBanner | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // The moment the banner was read, to tell whether it is showing now (kept in state so rendering stays pure).
  const [now, setNow] = useState(0);
  const take = (banner: SiteBanner) => {
    setSaved(banner);
    setNow(Date.now());
    setDraft({ ...banner, startsAt: toLocalInput(banner.startsAt), endsAt: toLocalInput(banner.endsAt) });
  };

  useEffect(() => {
    let current = true;
    fetch("/api/admin/banner", { cache: "no-store" })
      .then((response) => response.json() as Promise<{ ok?: boolean; error?: string; banner?: SiteBanner }>)
      .then((value) => { if (!current) return; if (value.ok && value.banner) take(value.banner); else setError(value.error ?? "Request failed."); })
      .catch((cause) => { if (current) setError(cause instanceof Error ? cause.message : String(cause)); });
    return () => { current = false; };
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!draft) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const body = { active: draft.active, textMn: draft.textMn, textEn: draft.textEn, linkUrl: draft.linkUrl, linkMn: draft.linkMn, linkEn: draft.linkEn,
        startsAt: fromLocalInput(draft.startsAt), endsAt: fromLocalInput(draft.endsAt) };
      const response = await fetch("/api/admin/banner", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const value = await response.json() as { ok?: boolean; error?: string; banner?: SiteBanner };
      if (!response.ok || !value.ok || !value.banner) throw new Error(value.error ?? "Request failed.");
      take(value.banner); setNotice(w.saved);
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); } finally { setBusy(false); }
  }

  if (!draft || !saved) return <section className="admin-panel admin-users"><div className="admin-panel-heading"><div><h2>{w.title}</h2></div></div>{error ? <p className="admin-alert error">{error}</p> : <div className="admin-empty">{w.loading}</div>}</section>;

  const state =!saved.active ? w.stateOff
    : saved.startsAt && Date.parse(saved.startsAt) > now ? w.stateWaiting
      : saved.endsAt && Date.parse(saved.endsAt) <= now ? w.stateEnded : w.stateOn;
  const set = (patch: Partial<Draft>) => setDraft({ ...draft, ...patch });
  const previewText = locale === "mn" ? draft.textMn : draft.textEn;
  const previewLink = locale === "mn" ? draft.linkMn : draft.linkEn;

  return (
    <section className="admin-panel admin-users admin-banner">
      <div className="admin-panel-heading"><div><h2>{w.title}</h2><p>{w.intro}</p></div></div>
      <p><span className={`admin-state${state === w.stateOn ? " is-live" : ""}`}>{state}</span>
        {saved.updatedAt && <small> · {w.lastSaved}: {saved.updatedBy} · {new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : "en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ulaanbaatar" }).format(new Date(saved.updatedAt))}</small>}</p>
      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {notice && <p className="admin-alert success" role="status">{notice}</p>}
      <form className="admin-form" onSubmit={save}>
        <label className="admin-tag-picker__option"><input type="checkbox" checked={draft.active} onChange={(event) => set({ active: event.target.checked })} /> {w.active}</label>
        <label>{w.textMn} <small>({draft.textMn.length}/240)</small><textarea rows={2} maxLength={240} value={draft.textMn} onChange={(event) => set({ textMn: event.target.value })} /></label>
        <label>{w.textEn} <small>({draft.textEn.length}/240)</small><textarea rows={2} maxLength={240} value={draft.textEn} onChange={(event) => set({ textEn: event.target.value })} /></label>
        <label>{w.link} <small>{w.linkHint}</small><input maxLength={500} value={draft.linkUrl} placeholder="/mn/quote" onChange={(event) => set({ linkUrl: event.target.value })} /></label>
        <label>{w.linkMn}<input maxLength={60} value={draft.linkMn} onChange={(event) => set({ linkMn: event.target.value })} /></label>
        <label>{w.linkEn}<input maxLength={60} value={draft.linkEn} onChange={(event) => set({ linkEn: event.target.value })} /></label>
        <label>{w.starts}<input type="datetime-local" value={draft.startsAt} onChange={(event) => set({ startsAt: event.target.value })} /></label>
        <label>{w.ends}<input type="datetime-local" value={draft.endsAt} onChange={(event) => set({ endsAt: event.target.value })} /></label>
        {previewText && (
          <div className="admin-banner__preview" aria-label={w.preview}>
            <small>{w.preview}</small>
            <p>{previewText}{draft.linkUrl && <> <u>{previewLink || "→"}</u></>}</p>
          </div>
        )}
        <button className="btn" type="submit" disabled={busy}>{busy ? w.saving : w.save}</button>
      </form>
    </section>
  );
}
