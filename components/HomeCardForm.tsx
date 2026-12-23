"use client";

import { useState, type FormEvent } from "react";
import ImagePicker from "@/components/ImagePicker";
import { adminText, type AdminCopyKey } from "@/lib/admin-dictionary";
import { blankHomeCard, type DestinationCard, type HomeCardContent, type HomeCardList, type StatCard } from "@/lib/home-cards";
import type { TextLocale } from "@/lib/i18n";

// The form for a card staff add to the home page, in the website editor's Sections panel: a Popular Destinations panel (photo, title,
// text, link) or a figure (number and caption). Saving and removing are done by the caller (components/WebsiteEditor.tsx).

type Props<L extends HomeCardList> = {
  locale: TextLocale; list: L; content: HomeCardContent[L] | null; busy: boolean;
  onSave: (content: HomeCardContent[L]) => void; onCancel: () => void; onRemove?: () => void;
};

export default function HomeCardForm<L extends HomeCardList>({ locale, list, content, busy, onSave, onCancel, onRemove }: Props<L>) {
  const t = (key: AdminCopyKey) => adminText(locale, key);
  const [draft, setDraft] = useState<HomeCardContent[L]>(content ?? blankHomeCard[list]);
  const set = (patch: Partial<HomeCardContent[L]>) => setDraft((current) => ({ ...current, ...patch }));
  const submit = (event: FormEvent) => { event.preventDefault(); onSave(draft); };
  const pair = (value: { mn: string; en: string }, lang: "mn" | "en", text: string) => ({ ...value, [lang]: text });

  let fields;
  if (list === "destinations") {
    const card = draft as DestinationCard;
    const setCard = (patch: Partial<DestinationCard>) => set(patch as Partial<HomeCardContent[L]>);
    fields = (
      <>
        <div>
          <p className="admin-blog__label">{t("cardPhoto")}</p>
          <ImagePicker locale={locale} imageKey={card.imageKey || null} focalX={card.focalX} focalY={card.focalY}
            altMn={card.alt.mn || card.title.mn} altEn={card.alt.en || card.title.en} aspectRatio={16 / 10}
            onChange={(value) => setCard({ imageKey: value.imageKey ?? "", focalX: value.focalX, focalY: value.focalY, alt: { mn: value.altMn, en: value.altEn } })} />
        </div>
        <label>{t("cardTitleMn")}<input required maxLength={120} value={card.title.mn} onChange={(event) => setCard({ title: pair(card.title, "mn", event.target.value) })} /></label>
        <label>{t("cardTitleEn")}<input required maxLength={120} value={card.title.en} onChange={(event) => setCard({ title: pair(card.title, "en", event.target.value) })} /></label>
        <label>{t("cardBodyMn")} <small>{t("cardBodyHint")}</small><textarea required rows={5} maxLength={1500} value={card.body.mn} onChange={(event) => setCard({ body: pair(card.body, "mn", event.target.value) })} /></label>
        <label>{t("cardBodyEn")}<textarea required rows={5} maxLength={1500} value={card.body.en} onChange={(event) => setCard({ body: pair(card.body, "en", event.target.value) })} /></label>
        <label>{t("cardLink")} <small>{t("cardLinkHint")}</small><input maxLength={300} value={card.href} onChange={(event) => setCard({ href: event.target.value })} /></label>
      </>
    );
  } else {
    const stat = draft as StatCard;
    const setStat = (patch: Partial<StatCard>) => set(patch as Partial<HomeCardContent[L]>);
    fields = (
      <>
        <label>{t("statValue")} <small>{t("statValueHint")}</small><input required maxLength={24} value={stat.value} onChange={(event) => setStat({ value: event.target.value })} /></label>
        <label>{t("statLabelMn")}<input required maxLength={80} value={stat.label.mn} onChange={(event) => setStat({ label: pair(stat.label, "mn", event.target.value) })} /></label>
        <label>{t("statLabelEn")}<input required maxLength={80} value={stat.label.en} onChange={(event) => setStat({ label: pair(stat.label, "en", event.target.value) })} /></label>
      </>
    );
  }

  return (
    <form className="admin-form admin-card-form" onSubmit={submit}>
      <p className="admin-site-editor__legend">{list !== "destinations" ? (content ? t("statEditTitle") : t("statNew")) : content ? t("cardEditTitle") : t("cardNew")}</p>
      {fields}
      <div className="admin-blog__actions">
        <button className="btn" type="submit" disabled={busy}>{t("cardSave")}</button>
        <button className="admin-link" type="button" disabled={busy} onClick={onCancel}>{t("cardCancel")}</button>
        {onRemove && <button className="admin-link admin-blog__remove" type="button" disabled={busy} onClick={onRemove}>{t("cardRemove")}</button>}
      </div>
    </form>
  );
}
