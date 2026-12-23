"use client";

import { useState, type FormEvent } from "react";
import type { TextLocale } from "@/lib/i18n";
import { blankHomeCard, type DestinationCard, type HomeCardList, type StatCard } from "@/lib/home-cards";
import { mediaUrl } from "@/lib/media";
import { optimizedImage, uploadFile } from "@/lib/media-upload";
import { listLabel, editorText } from "./strings";

type Props = { locale: TextLocale; list: HomeCardList; scope: string; onClose: () => void; onAdded: () => void };

/**
 * Adds a card to a home page list from the on-site editor: a figure (figures band, aircraft band) or a Popular Destinations panel.
 * Unlike text edits it is saved at once (POST /api/admin/home-cards, the same as the website editor), because the page has to be
 * rendered again to show it; then it can be edited, moved and hidden on the page like any other card.
 */
export default function AddPanel({ locale, list, scope, onClose, onAdded }: Props) {
  const t = (key: Parameters<typeof editorText>[1]) => editorText(locale, key);
  const [stat, setStat] = useState<StatCard>(blankHomeCard.stats);
  const [card, setCard] = useState<DestinationCard>(blankHomeCard.destinations);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isCard = list === "destinations";

  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const optimized = await optimizedImage(file);
      const imageKey = await uploadFile(optimized.file, { width: optimized.width, height: optimized.height, durationMs: null });
      setCard((current) => ({ ...current, imageKey }));
    } catch {
      setError(t("uploadFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const content = isCard ? { ...card, alt: { mn: card.title.mn, en: card.title.en } } : stat;
    try {
      const response = await fetch("/api/admin/home-cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ list, content }),
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (response.ok && data.ok) onAdded();
      else setError(typeof data.error === "string" ? data.error : t("saveFailed"));
    } catch {
      setError(t("saveFailed"));
    } finally {
      setBusy(false);
    }
  }

  const pair = (value: { mn: string; en: string }, lang: "mn" | "en", text: string) => ({ ...value, [lang]: text });

  return (
    <aside className="ajet-panel" data-ajet-ui role="dialog" aria-label={t(isCard ? "addCard" : "addFigure")}>
      <header className="ajet-panel__head">
        <div>
          <p className="ajet-panel__kind">{listLabel(locale, scope)}</p>
          <h2>{t(isCard ? "addCard" : "addFigure")}</h2>
        </div>
        <button type="button" className="ajet-icon" onClick={onClose} aria-label={t("close")}>×</button>
      </header>
      <form className="ajet-panel__form" onSubmit={submit}>
        {isCard ? (
          <>
            <label className="ajet-panel__field">
              <span>{t("photo")}</span>
              {card.imageKey && <img src={mediaUrl(card.imageKey)} alt="" style={{ width: "100%", aspectRatio: "16 / 10", objectFit: "cover", borderRadius: 8 }} />}
              <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(event) => void upload(event.currentTarget.files?.[0])} />
            </label>
            <label className="ajet-panel__field"><span>{t("cardTitleMn")}</span>
              <input required maxLength={120} value={card.title.mn} onChange={(event) => setCard({ ...card, title: pair(card.title, "mn", event.target.value) })} /></label>
            <label className="ajet-panel__field"><span>{t("cardTitleEn")}</span>
              <input required maxLength={120} value={card.title.en} onChange={(event) => setCard({ ...card, title: pair(card.title, "en", event.target.value) })} /></label>
            <label className="ajet-panel__field"><span>{t("cardBodyMn")}</span>
              <textarea required rows={4} maxLength={1500} value={card.body.mn} onChange={(event) => setCard({ ...card, body: pair(card.body, "mn", event.target.value) })} /></label>
            <label className="ajet-panel__field"><span>{t("cardBodyEn")}</span>
              <textarea required rows={4} maxLength={1500} value={card.body.en} onChange={(event) => setCard({ ...card, body: pair(card.body, "en", event.target.value) })} /></label>
            <label className="ajet-panel__field"><span>{t("cardLink")}</span>
              <input maxLength={300} placeholder="/mn/estimate" value={card.href} onChange={(event) => setCard({ ...card, href: event.target.value })} /></label>
          </>
        ) : (
          <>
            <label className="ajet-panel__field"><span>{t("figureValue")}</span>
              <input required maxLength={24} value={stat.value} onChange={(event) => setStat({ ...stat, value: event.target.value })} /></label>
            <label className="ajet-panel__field"><span>{t("figureLabelMn")}</span>
              <input required maxLength={80} value={stat.label.mn} onChange={(event) => setStat({ ...stat, label: pair(stat.label, "mn", event.target.value) })} /></label>
            <label className="ajet-panel__field"><span>{t("figureLabelEn")}</span>
              <input required maxLength={80} value={stat.label.en} onChange={(event) => setStat({ ...stat, label: pair(stat.label, "en", event.target.value) })} /></label>
          </>
        )}
        <p className="ajet-panel__help">{t("addNowNote")}</p>
        {error && <p className="ajet-panel__error" role="alert">{error}</p>}
        <footer className="ajet-panel__foot">
          <span />
          <div className="ajet-panel__ends">
            <button type="button" className="ajet-button ajet-button--quiet" onClick={onClose}>{t("cancel")}</button>
            <button type="submit" className="ajet-button" disabled={busy || (isCard && !card.imageKey)}>{busy ? t("saving") : t("addNow")}</button>
          </div>
        </footer>
      </form>
    </aside>
  );
}
