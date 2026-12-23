"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { COPIED_HOLD_MS, copyText } from "@/lib/motion";
import type { TextLocale } from "@/lib/i18n";
import { mediaUrl } from "@/lib/media";
import { imageTypes, inspectVideo, optimizedImage, uploadFile, videoTypes } from "@/lib/media-upload";
import { photoLabels } from "@/lib/photo-slots";
import { formatShortDay } from "@/lib/format";

// The media library: every photo and video uploaded to the site, where each is used, and uploading new ones.
// Files are placed on pages from the Photos screen or the website editor; this screen does not delete anything.

type Item = {
  id: string; key: string; kind: "image" | "video"; mime: string; sizeBytes: number; width: number | null; height: number | null;
  durationMs: number | null; uploadedBy: string; createdAt: string; usedIn: Array<{ type: string; ref: string; name: string }>;
};
type Filter = "all" | "image" | "video" | "unused";

const words = {
  mn: {
    title: "Файлын сан", intro: "Сайтад байршуулсан бүх зураг, бичлэг. Хаана ашиглагдаж байгааг харж, шинээр байршуулна. Хуудсанд байрлуулахдаа \"Сайтын зураг\" хэсэг эсвэл вэбсайт засварлагчийг ашиглана.",
    upload: "＋ Файл байршуулах", uploading: "Байршуулж байна…", uploaded: "Байршууллаа.", loading: "Ачаалж байна…", empty: "Файл алга.",
    filters: { all: "Бүгд", image: "Зураг", video: "Бичлэг", unused: "Ашиглагдаагүй" } as Record<Filter, string>,
    search: "Файлын нэрээр хайх", usedIn: "Ашигласан", unused: "Ашиглагдаагүй", copy: "Холбоос хуулах", copied: "Хуулагдлаа", open: "Нээх",
    by: "Байршуулсан", types: { slot: "Зураг", aircraft: "Нисдэг тэрэг", destination: "Чиглэл" } as Record<string, string>,
    hint: "JPEG, PNG, WebP зураг (автоматаар шахна) эсвэл MP4/WebM бичлэг.", total: (n: number, size: string) => size ? `${n} файл · ${size}` : `${n} файл`,
  },
  en: {
    title: "File library", intro: "Every photo and video uploaded to the site, where each one is used, and uploading new ones. To place a file on a page, use Site photos or the website editor.",
    upload: "＋ Upload a file", uploading: "Uploading…", uploaded: "Uploaded.", loading: "Loading…", empty: "No files.",
    filters: { all: "All", image: "Photos", video: "Videos", unused: "Not used" } as Record<Filter, string>,
    search: "Search by file name", usedIn: "Used in", unused: "Not used anywhere", copy: "Copy link", copied: "Copied", open: "Open",
    by: "Uploaded by", types: { slot: "Photo", aircraft: "Aircraft", destination: "Destination" } as Record<string, string>,
    hint: "JPEG, PNG or WebP photos (compressed automatically) or MP4/WebM videos.", total: (n: number, size: string) => size ? `${n} files · ${size}` : `${n} files`,
  },
};

const megabytes = (bytes: number) => bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export default function MediaLibrary({ locale }: { locale: TextLocale }) {
  const w = words[locale];
  const [items, setItems] = useState<Item[] | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/media/library", { cache: "no-store" });
      const value = await response.json() as { ok?: boolean; error?: string; items?: Item[] };
      if (!response.ok || !value.ok || !value.items) throw new Error(value.error ?? "Request failed.");
      setItems(value.items); setError("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); setItems([]); }
  }, []);

  useEffect(() => { const timer = setTimeout(() => void load(), 0); return () => clearTimeout(timer); }, [load]);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true); setError(""); setNotice("");
    try {
      for (const original of Array.from(files)) {
        if (imageTypes.includes(original.type)) {
          const { file, width, height } = await optimizedImage(original);
          await uploadFile(file, { width, height, durationMs: null });
        } else if (videoTypes.includes(original.type)) {
          const { width, height, durationMs } = await inspectVideo(original);
          await uploadFile(original, { width, height, durationMs });
        } else {
          throw new Error(w.hint);
        }
      }
      setNotice(w.uploaded); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); } finally {
      setBusy(false); if (input.current) input.current.value = "";
    }
  }

  function copy(item: Item) {
    const url = new URL(mediaUrl(item.key), window.location.origin).toString();
    void copyText(url).then((done) => { if (!done) return; setCopied(item.id); setTimeout(() => setCopied(""), COPIED_HOLD_MS); });
  }

  const day = (value: string) => formatShortDay(value, locale);
  const term = query.trim().toLowerCase();
  const shown = (items ?? []).filter((item) =>
    (filter === "all" || (filter === "unused" ? item.usedIn.length === 0 : item.kind === filter)) && (!term || item.key.toLowerCase().includes(term)));
  const usage = (use: Item["usedIn"][number]) => use.type === "slot" ? (photoLabels[use.ref]?.[locale] ?? use.ref) : use.name;

  return (
    <section className="admin-panel admin-users admin-media">
      <div className="admin-panel-heading"><div><h2>{w.title}</h2><p>{w.intro}</p></div></div>
      <div className="request-tools">
        <input ref={input} type="file" hidden multiple accept={[...imageTypes, ...videoTypes].join(",")} onChange={(event) => void upload(event.target.files)} />
        <button type="button" className="btn" disabled={busy} onClick={() => input.current?.click()}>{busy ? w.uploading : w.upload}</button>
        <small>{w.hint}</small>
      </div>
      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {notice && <p className="admin-alert success" role="status">{notice}</p>}
      <input className="admin-search" type="search" placeholder={w.search} aria-label={w.search} value={query} onChange={(event) => setQuery(event.target.value)} />
      <div className="admin-filter-chips" role="group">
        {(Object.keys(w.filters) as Filter[]).map((value) => (
          <button key={value} type="button" aria-pressed={filter === value} className={filter === value ? "is-active" : undefined} onClick={() => setFilter(value)}>{w.filters[value]}</button>
        ))}
      </div>
      {items === null ? <div className="admin-empty">{w.loading}</div> : (
        <>
          <p><small>{w.total(shown.length, shown.length ? megabytes(shown.reduce((sum, item) => sum + item.sizeBytes, 0)) : "")}</small></p>
          {shown.length === 0 ? <div className="admin-empty">{w.empty}</div> : (
            <ul className="admin-media__grid">
              {shown.map((item) => (
                <li key={item.id} className="admin-media__item">
                  <a className="admin-media__thumb" href={mediaUrl(item.key)} target="_blank" rel="noreferrer" aria-label={w.open}>
                    {item.kind === "image"
                      ? <img src={mediaUrl(item.key)} alt="" loading="lazy" width={item.width ?? undefined} height={item.height ?? undefined} />
                      : <video src={mediaUrl(item.key)} muted preload="metadata" />}
                  </a>
                  <div className="admin-media__meta">
                    <b title={item.key}>{item.key.replace(/^uploads\//, "")}</b>
                    <small>{[item.width && item.height ? `${item.width}×${item.height}` : "", megabytes(item.sizeBytes), item.durationMs ? `${Math.round(item.durationMs / 1000)} s` : ""].filter(Boolean).join(" · ")}</small>
                    <small>{w.by}: {item.uploadedBy} · {day(item.createdAt)}</small>
                    {item.usedIn.length === 0 ? <span className="admin-tag">{w.unused}</span> : (
                      <span className="admin-tag-list">{item.usedIn.map((use) => <span key={`${use.type}-${use.ref}`} className="admin-tag">{w.types[use.type] ?? use.type}: {usage(use)}</span>)}</span>
                    )}
                    <button type="button" className="admin-link" onClick={() => copy(item)}>{copied === item.id ? <span className="ajet-copied"><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>{w.copied}</span> : w.copy}</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
