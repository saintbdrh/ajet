"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { TextLocale } from "@/lib/i18n";

type Me = { email: string; role: string; name: string; phone: string; locale: TextLocale };

const words = {
  mn: {
    title: "Миний мэдээлэл", intro: "Таны нэр имэйлд гарын үсэг болж орно, хамт олон таныг нэрээр нь таньна.",
    email: "Имэйл", name: "Нэр", phone: "Утас", language: "Хэл", optional: "заавал биш", phoneHelp: "8 оронтой дугаар",
    save: "Хадгалах", saving: "Хадгалж байна…", saved: "Хадгаллаа.", loading: "Ачаалж байна…", failed: "Ачаалж чадсангүй.",
    emailHelp: "Нэвтрэх имэйлийг эзэмшигч л өөрчилнө.",
  },
  en: {
    title: "My profile", intro: "Your name is used to sign the emails you send, and your team sees who you are.",
    email: "Email", name: "Name", phone: "Phone", language: "Language", optional: "optional", phoneHelp: "8-digit number",
    save: "Save", saving: "Saving…", saved: "Saved.", loading: "Loading…", failed: "Could not load.",
    emailHelp: "Only an owner can change the sign-in email.",
  },
};

export default function MyProfile({ locale }: { locale: TextLocale }) {
  const w = words[locale];
  const [me, setMe] = useState<Me | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [language, setLanguage] = useState<TextLocale>("mn");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/profile", { cache: "no-store" })
      .then((response) => response.json().then((json) => ({ response, value: json as { ok?: boolean } & Partial<Me> })))
      .then(({ response, value }) => {
        if (cancelled) return;
        if (!response.ok || !value.ok || !value.email) { setError(w.failed); return; }
        setMe(value as Me); setName(value.name ?? ""); setPhone(value.phone ?? ""); setLanguage(value.locale ?? "mn");
      })
      .catch(() => { if (!cancelled) setError(w.failed); });
    return () => { cancelled = true; };
  }, [w.failed]);

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/profile", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, phone, locale: language }) });
      const value = await response.json().catch(() => null) as { ok?: boolean; error?: string } | null;
      if (!response.ok || !value?.ok) throw new Error(value?.error ?? w.failed);
      setNotice(w.saved);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="admin-panel">
      <div className="admin-panel-heading"><div><h2>{w.title}</h2><p>{w.intro}</p></div></div>
      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {notice && <p className="admin-alert success" role="status">{notice}</p>}
      {!me && !error && <div className="admin-empty">{w.loading}</div>}
      {me && (
        <form className="admin-form" onSubmit={save}>
          <label>{w.email} <small>({w.emailHelp})</small><input value={me.email} readOnly /></label>
          <label>{w.name}<input required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} /></label>
          <label>{w.phone} <small>({w.optional}, {w.phoneHelp})</small><input type="tel" inputMode="tel" maxLength={40} value={phone} onChange={(event) => setPhone(event.target.value)} /></label>
          <label>{w.language}<select value={language} onChange={(event) => setLanguage(event.target.value as TextLocale)}><option value="mn">Монгол</option><option value="en">English</option></select></label>
          <div className="admin-form-actions"><button className="btn" type="submit" disabled={busy}>{busy ? w.saving : w.save}</button></div>
        </form>
      )}
    </section>
  );
}
