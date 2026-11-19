"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/i18n";

type Version = { subject: string; body: string; custom: boolean };
type Item = { key: string; kind: "quote" | "customer" | "application"; label: Record<Locale, string>; mn: Version; en: Version };

const words = {
  mn: {
    title: "Имэйлийн загвар", intro: "Ажилтнууд хүсэлт, үйлчлүүлэгч, анкет дээрээс имэйл бичихдээ эдгээр загварыг ашиглана. Монгол, Англи хоёр хэлээр тусад нь засна.",
    kinds: { quote: "Нислэгийн хүсэлт", customer: "Үйлчлүүлэгч", application: "Ажлын анкет" },
    language: "Хэл", subject: "Гарчиг", message: "Мессеж", save: "Хадгалах", saving: "Хадгалж байна…", reset: "Анхны загвар руу буцаах",
    saved: "Хадгаллаа.", restored: "Анхны загварыг сэргээлээ.", custom: "өөрчилсөн", builtIn: "анхны",
    placeholders: "Ашиглаж болох үг (хаалттай бичнэ):", confirmReset: "Таны өөрчлөлт устаж, анхны загвар сэргэнэ. Үргэлжлүүлэх үү?",
    loading: "Ачаалж байна…", failed: "Ачаалж чадсангүй.", pick: "Загвараа сонгоно уу.",
    helpNames: { name: "хүлээн авагчийн нэр", reference: "хүсэлтийн дугаар", route: "чиглэл", date: "огноо", staff: "илгээж буй хүний нэр" } as Record<string, string>,
  },
  en: {
    title: "Email templates", intro: "Staff use these when they write an email from a request, a customer or an application. Mongolian and English are edited separately.",
    kinds: { quote: "Flight requests", customer: "Customers", application: "Job applications" },
    language: "Language", subject: "Subject", message: "Message", save: "Save", saving: "Saving…", reset: "Restore the built-in text",
    saved: "Saved.", restored: "Built-in text restored.", custom: "edited", builtIn: "built-in",
    placeholders: "Words you can use (write them in braces):", confirmReset: "Your changes will be lost and the built-in text comes back. Continue?",
    loading: "Loading…", failed: "Could not load.", pick: "Pick a template.",
    helpNames: { name: "the person's name", reference: "request number", route: "route", date: "date", staff: "the sender's name" } as Record<string, string>,
  },
};

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, headers: { "content-type": "application/json", ...init?.headers } });
  const value = await response.json().catch(() => null) as ({ ok?: boolean; error?: string } & T) | null;
  if (!response.ok || !value?.ok) throw new Error(value?.error ?? "Request failed.");
  return value;
}

export default function EmailTemplatesAdmin({ locale }: { locale: Locale }) {
  const w = words[locale];
  const [items, setItems] = useState<Item[] | null>(null);
  const [placeholders, setPlaceholders] = useState<string[]>([]);
  const [key, setKey] = useState("");
  const [lang, setLang] = useState<Locale>("mn");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function show(list: Item[], nextKey: string, nextLang: Locale) {
    const item = list.find((entry) => entry.key === nextKey);
    if (!item) return;
    setKey(nextKey); setLang(nextLang); setSubject(item[nextLang].subject); setBody(item[nextLang].body);
  }

  useEffect(() => {
    let cancelled = false;
    call<{ items: Item[]; placeholders: string[] }>("/api/admin/mail/templates", { cache: "no-store" })
      .then((data) => {
        if (cancelled) return;
        setItems(data.items); setPlaceholders(data.placeholders);
        const first = data.items[0];
        setKey(first.key); setSubject(first.mn.subject); setBody(first.mn.body);
      })
      .catch((cause) => { if (!cancelled) setError(cause instanceof Error ? cause.message : w.failed); });
    return () => { cancelled = true; };
  }, [w.failed]);

  async function reload(nextKey: string, nextLang: Locale) {
    const data = await call<{ items: Item[] }>("/api/admin/mail/templates", { cache: "no-store" });
    setItems(data.items); show(data.items, nextKey, nextLang);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      await call("/api/admin/mail/templates", { method: "PUT", body: JSON.stringify({ key, locale: lang, subject, body }) });
      await reload(key, lang); setNotice(w.saved);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    if (!window.confirm(w.confirmReset)) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await call(`/api/admin/mail/templates?key=${encodeURIComponent(key)}&locale=${lang}`, { method: "DELETE" });
      await reload(key, lang); setNotice(w.restored);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  }

  const current = items?.find((entry) => entry.key === key);
  return (
    <section className="admin-panel email-templates">
      <div className="admin-panel-heading"><div><h2>{w.title}</h2><p>{w.intro}</p></div></div>
      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {notice && <p className="admin-alert success" role="status">{notice}</p>}
      {!items && !error && <div className="admin-empty">{w.loading}</div>}
      {items && (
        <form className="admin-form" onSubmit={save}>
          <label>{w.title}<select value={key} onChange={(event) => show(items, event.target.value, lang)}>
            {(["quote", "customer", "application"] as const).map((kind) => <optgroup key={kind} label={w.kinds[kind]}>
              {items.filter((entry) => entry.kind === kind).map((entry) => <option key={entry.key} value={entry.key}>{entry.label[locale]}</option>)}
            </optgroup>)}
          </select></label>
          <label>{w.language}<select value={lang} onChange={(event) => show(items, key, event.target.value as Locale)}>
            <option value="mn">Монгол{current?.mn.custom ? ` (${w.custom})` : ` (${w.builtIn})`}</option>
            <option value="en">English{current?.en.custom ? ` (${w.custom})` : ` (${w.builtIn})`}</option>
          </select></label>
          <label>{w.subject}<input required maxLength={200} value={subject} onChange={(event) => setSubject(event.target.value)} /></label>
          <label>{w.message}<textarea required rows={12} maxLength={4000} value={body} onChange={(event) => setBody(event.target.value)} /></label>
          <p><small>{w.placeholders} {placeholders.map((name) => `{${name}} = ${w.helpNames[name] ?? name}`).join(" · ")}</small></p>
          <div className="admin-form-actions">
            <button className="btn" type="submit" disabled={busy || !current}>{busy ? w.saving : w.save}</button>
            {current?.[lang].custom && <button type="button" className="admin-link" disabled={busy} onClick={() => void reset()}>{w.reset}</button>}
          </div>
        </form>
      )}
    </section>
  );
}
