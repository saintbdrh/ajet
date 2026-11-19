"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/i18n";

type Kind = "quote" | "customer" | "application";
type Filled = { subject: string; body: string; custom: boolean };
type Template = { key: string; label: Record<Locale, string>; mn: Filled; en: Filled };
type Sent = { id: string; locale: Locale; to_email: string; subject: string; body: string; sent_by: string; status: "sent" | "failed"; error: string; created_at: string };
type Form = { to: { email: string; name: string; locale: Locale }; templates: Template[]; history: Sent[] };

const words = {
  mn: {
    open: "Имэйл бичих", close: "Хаах", to: "Хэнд", noEmail: "Энэ хүний имэйл хаяг бүртгэлгүй тул имэйл илгээх боломжгүй.",
    template: "Загвар", language: "Имэйлийн хэл", subject: "Гарчиг", message: "Мессеж", send: "Илгээх", sending: "Илгээж байна…",
    sent: "Илгээлээ.", history: "Илгээсэн имэйлүүд", none: "Одоогоор имэйл илгээгээгүй.", failed: "Илгээгдээгүй", by: "илгээсэн",
    loading: "Ачаалж байна…", edited: "Та загварыг өөрчилсөн. Өөр загвар сонговол таны бичсэн нь солигдоно.", custom: "өөрчилсөн",
    help: "Загварыг сонгоод, шаардлагатай бол засаад илгээнэ. Хариу бичвэл танд ирнэ.",
    languages: { mn: "Монгол", en: "English" } as Record<Locale, string>,
  },
  en: {
    open: "Write an email", close: "Close", to: "To", noEmail: "This person has no email address on file, so an email cannot be sent.",
    template: "Template", language: "Language of the email", subject: "Subject", message: "Message", send: "Send", sending: "Sending…",
    sent: "Sent.", history: "Emails sent", none: "No emails sent yet.", failed: "Not delivered", by: "sent by",
    loading: "Loading…", edited: "You changed the text. Choosing another template replaces what you wrote.", custom: "edited",
    help: "Pick a template, change it if needed, and send. Replies come to you.",
    languages: { mn: "Монгол", en: "English" } as Record<Locale, string>,
  },
};

/**
 * "Write an email" for a request, a customer or an applicant: pick a template, choose the language of the email (Mongolian or
 * English), edit the text and send. The address comes from the record on the server; what was sent is listed below.
 */
export default function EmailComposer({ kind, id, locale, startOpen = false, onClose }: { kind: Kind; id: string; locale: Locale; startOpen?: boolean; onClose?: () => void }) {
  const w = words[locale];
  const [open, setOpen] = useState(startOpen);
  const [form, setForm] = useState<Form | null>(null);
  const [key, setKey] = useState("");
  const [mailLocale, setMailLocale] = useState<Locale>("mn");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [edited, setEdited] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [history, setHistory] = useState<Sent[]>([]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch(`/api/admin/mail?kind=${kind}&id=${encodeURIComponent(id)}`, { cache: "no-store" })
      .then((response) => response.json().then((json) => ({ response, value: json as { ok?: boolean; error?: string } & Partial<Form> })))
      .then(({ response, value }) => {
        if (cancelled) return;
        if (!response.ok || !value.ok || !value.templates || !value.to) { setError(value.error ?? "Could not load the email form."); return; }
        const first = value.templates[0];
        setForm({ to: value.to, templates: value.templates, history: value.history ?? [] });
        setHistory(value.history ?? []);
        setKey(first.key); setMailLocale(value.to.locale);
        setSubject(first[value.to.locale].subject); setBody(first[value.to.locale].body); setEdited(false);
      })
      .catch(() => { if (!cancelled) setError("Could not load the email form."); });
    return () => { cancelled = true; };
  }, [open, kind, id]);

  function fill(nextKey: string, nextLocale: Locale) {
    const template = form?.templates.find((item) => item.key === nextKey);
    if (!template) return;
    if (edited && !window.confirm(w.edited)) return;
    setKey(nextKey); setMailLocale(nextLocale);
    setSubject(template[nextLocale].subject); setBody(template[nextLocale].body); setEdited(false);
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/mail", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, id, locale: mailLocale, subject, body }) });
      const value = await response.json().catch(() => null) as { ok?: boolean; error?: string; history?: Sent[] } | null;
      if (!response.ok || !value?.ok) { setError(value?.error ?? "The email could not be sent."); return; }
      setNotice(w.sent); setHistory(value.history ?? []); setEdited(false);
    } catch {
      setError("The email could not be sent.");
    } finally {
      setBusy(false);
    }
  }

  const date = (value: string) => new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : "en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ulaanbaatar" }).format(new Date(value));

  if (!open) return onClose ? null : <button type="button" className="btn secondary email-open" onClick={() => setOpen(true)}>{w.open}</button>;
  return (
    <div className="email-composer">
      <div className="email-composer-head"><strong>{w.open}</strong><button type="button" className="admin-link" onClick={() => { setOpen(false); onClose?.(); }}>{w.close}</button></div>
      {!form && !error && <p className="admin-empty">{w.loading}</p>}
      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {notice && <p className="admin-alert success" role="status">{notice}</p>}
      {form && (!form.to.email ? <p className="admin-alert" role="status">{w.noEmail}</p> : (
        <form className="admin-form" onSubmit={send}>
          <p className="email-composer-help">{w.help}</p>
          <p><strong>{w.to}:</strong> {form.to.name} &lt;{form.to.email}&gt;</p>
          <label>{w.template}<select value={key} onChange={(event) => fill(event.target.value, mailLocale)}>
            {form.templates.map((template) => <option key={template.key} value={template.key}>{template.label[locale]}{template[mailLocale].custom ? ` (${w.custom})` : ""}</option>)}
          </select></label>
          <label>{w.language}<select value={mailLocale} onChange={(event) => fill(key, event.target.value as Locale)}>
            {(["mn", "en"] as Locale[]).map((value) => <option key={value} value={value}>{w.languages[value]}</option>)}
          </select></label>
          <label>{w.subject}<input required maxLength={200} value={subject} onChange={(event) => { setSubject(event.target.value); setEdited(true); }} /></label>
          <label>{w.message}<textarea required rows={10} maxLength={4000} value={body} onChange={(event) => { setBody(event.target.value); setEdited(true); }} /></label>
          <div className="admin-form-actions"><button className="btn" type="submit" disabled={busy || !subject.trim() || !body.trim()}>{busy ? w.sending : w.send}</button></div>
        </form>
      ))}
      {form && <div className="email-history">
        <h4>{w.history}</h4>
        {history.length === 0 ? <p className="admin-empty">{w.none}</p> : (
          <ul>{history.map((item) => (
            <li key={item.id}>
              <small>{date(item.created_at)} · {w.languages[item.locale]} · {w.by} {item.sent_by}{item.status === "failed" && <> · <strong>{w.failed}</strong></>}</small>
              <strong>{item.subject}</strong>
              <details><summary>{item.to_email}</summary><pre>{item.body}</pre></details>
            </li>
          ))}</ul>
        )}
      </div>}
    </div>
  );
}
