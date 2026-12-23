"use client";

import { useEffect, useState, type FormEvent } from "react";
import AdminHistory from "@/components/AdminHistory";
import ImagePicker from "@/components/ImagePicker";
import { adminText } from "@/lib/admin-dictionary";
import { apiRequest } from "@/lib/api-client";
import type { TextLocale } from "@/lib/i18n";
import { mediaUrl } from "@/lib/media";
import type { CustomPartner, PartnerBadge, PartnerContent } from "@/lib/partners";

// The partners a blog post can be about, under the posts on the admin Blog screen: the built-in ones (lib/partners.ts, read-only) and
// the ones staff add here with a name and a logo. A post that names a partner shows in the home page's Partners section with its logo.

export type PartnerChoice = { id: string; name: string };
type List = { builtIn: PartnerBadge[]; custom: CustomPartner[] };
const blank: PartnerContent = { name: "", logo: null, logoLight: null };

/** Loads the partners for the Blog screen; `reload` after a change. */
export function usePartners() {
  const [list, setList] = useState<List | null>(null);
  const [error, setError] = useState("");
  const reload = () => apiRequest<{ builtIn: PartnerBadge[]; custom: CustomPartner[] }>("/api/admin/partners", { cache: "no-store" })
    .then((value) => { setList({ builtIn: value.builtIn, custom: value.custom }); setError(""); })
    .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : String(cause)));
  useEffect(() => { void Promise.resolve().then(reload); }, []);
  const choices: PartnerChoice[] = list ? [...list.builtIn, ...list.custom.map((partner) => ({ id: partner.id, name: partner.content.name }))] : [];
  return { list, setList, error, reload, choices };
}

export default function PartnersAdmin({ locale, partners }: { locale: TextLocale; partners: ReturnType<typeof usePartners> }) {
  const t = (key: Parameters<typeof adminText>[1]) => adminText(locale, key);
  const { list, setList, error: loadError } = partners;
  // null: no form open; "new": adding; otherwise the id being changed.
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<PartnerContent>(blank);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [historyKey, setHistoryKey] = useState(0);

  function open(partner: CustomPartner | null) {
    setError(""); setNotice("");
    setEditing(partner ? partner.id : "new");
    setDraft(partner ? partner.content : blank);
  }

  async function run(change: () => Promise<{ custom: CustomPartner[] }>, done: string) {
    setBusy(true); setError(""); setNotice("");
    try {
      const value = await change();
      setList((current) => current && { ...current, custom: value.custom });
      setEditing(null); setNotice(done); setHistoryKey((key) => key + 1);
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); } finally { setBusy(false); }
  }

  function save(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    void run(() => apiRequest(editing === "new" ? "/api/admin/partners" : `/api/admin/partners/${editing}`, {
      method: editing === "new" ? "POST" : "PUT", body: JSON.stringify({ content: draft }),
    }), t("partnerSaved"));
  }

  function remove(id: string) {
    if (!window.confirm(t("partnerConfirmRemove"))) return;
    void run(() => apiRequest(`/api/admin/partners/${id}`, { method: "DELETE" }), t("partnerRemoved"));
  }

  const logo = (key: string | null, field: "logo" | "logoLight", label: string, hint?: string) => (
    <div>
      <p className="admin-blog__label">{label}{hint && <> <small>{hint}</small></>}</p>
      <ImagePicker locale={locale} imageKey={key} focalX={50} focalY={50} altMn={draft.name} altEn={draft.name} aspectRatio={3} noAlt
        onChange={(value) => setDraft((current) => ({ ...current, [field]: value.imageKey }))} />
    </div>
  );

  return (
    <section className="admin-partners" aria-labelledby="admin-partners-title">
      <div className="admin-panel-heading">
        <div><h3 id="admin-partners-title">{t("partnersTitle")}</h3><p>{t("partnersIntro")}</p></div>
        {!editing && <button className="btn" type="button" onClick={() => open(null)}>{t("partnerAdd")}</button>}
      </div>
      {(error || loadError) && <p className="admin-alert error" role="alert">{error || loadError}</p>}
      {notice && <p className="admin-alert success" role="status">{notice}</p>}
      {editing ? (
        <form className="admin-form" onSubmit={save}>
          <label>{t("partnerName")} <small>{t("partnerNameHint")}</small>
            <input required maxLength={120} value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} />
          </label>
          {logo(draft.logo, "logo", t("partnerLogo"))}
          {logo(draft.logoLight, "logoLight", t("partnerLogoLight"), t("partnerLogoLightHint"))}
          <div className="admin-blog__actions">
            <button className="btn" type="submit" disabled={busy}>{t("cardSave")}</button>
            <button className="admin-link" type="button" disabled={busy} onClick={() => setEditing(null)}>{t("cardCancel")}</button>
            {editing !== "new" && <button className="admin-link admin-blog__remove" type="button" disabled={busy} onClick={() => remove(editing)}>{t("cardRemove")}</button>}
          </div>
        </form>
      ) : list && (
        <ul className="admin-partner-list">
          {list.custom.map((partner) => (
            <li key={partner.id}>
              {partner.content.logo ? <img src={mediaUrl(partner.content.logo)} alt="" /> : <span aria-hidden="true" />}
              <strong>{partner.content.name}</strong>
              <button className="admin-link" type="button" onClick={() => open(partner)}>{t("cardEdit")}</button>
            </li>
          ))}
          {list.builtIn.map((partner) => (
            <li key={partner.id} className="is-built-in">
              {partner.logo ? <img src={partner.logo} alt="" /> : <span aria-hidden="true" />}
              <strong>{partner.name}</strong>
              <small>{t("partnerBuiltIn")}</small>
            </li>
          ))}
        </ul>
      )}
      <AdminHistory key={historyKey} locale={locale} entityType="partner" entityId="*" onRestored={() => { void partners.reload(); }} />
    </section>
  );
}
