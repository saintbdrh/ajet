"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/i18n";

type View = "company" | "integrations" | "messages" | "audit";
type Service = { ready: boolean; detail: string };
type Status = { services: Record<"database" | "email" | "sms" | "telegram" | "spam" | "storage" | "site" | "retries", Service>; alertRecipients: number };
type Message = { source: "auto" | "staff"; id: string; at: string; channel: string; recipient: string; subject: string; status: string; attempts: number; error: string; about: string; by: string };
type AuditRow = { id: number; at: string; actor: string; action: string; entity: string; ref: string; detail: string };

const words = {
  mn: {
    title: "Тохиргоо", intro: "Компанийн мэдээлэл, холбогдсон үйлчилгээ, илгээсэн мессеж, хэн юу өөрчилснийг нэг дороос.",
    tabs: { company: "Компанийн мэдээлэл", integrations: "Холболтууд", messages: "Илгээсэн мессеж", audit: "Өөрчлөлтийн бүртгэл" },
    phone: "Утас", email: "Имэйл", addressMn: "Хаяг (монгол)", addressEn: "Хаяг (англи)", save: "Хадгалах", saving: "Хадгалж байна…", saved: "Хадгаллаа. Сайтын хөл хэсэгт шууд харагдана.",
    companyHelp: "Сайтын хөл хэсэг болон холбоо барих хэсэгт харагдана. Хоосон үлдээвэл анхны бичвэр харагдана.",
    loading: "Ачаалж байна…", failed: "Ачаалж чадсангүй.", ready: "Холбогдсон", missing: "Тохируулаагүй", test: "Туршилт илгээх", testing: "Илгээж байна…",
    testSent: (to: string) => `Туршилтын мессеж илгээлээ: ${to}`,
    services: {
      database: ["Өгөгдлийн сан", "Хүсэлт, агуулга хадгалагдана. Дэлгэрэнгүй: хэрэглэсэн migration-ийн тоо."],
      email: ["Имэйл (Resend)", "Санал, мэдэгдэл, ажилтны имэйл илгээнэ."],
      sms: ["SMS", "Ажилтанд SMS мэдэгдэл илгээнэ. Операторын мэдээлэл ирэх хүртэл туршилтын горимд."],
      telegram: ["Telegram", "Хуучин мэдэгдлийн суваг, SMS баталгаажих хүртэл ажиллана."],
      spam: ["Спамаас хамгаалалт (Turnstile)", "Вэбийн маягтуудыг роботоос хамгаална."],
      storage: ["Файл хадгалах сан", "Зураг, видео, CV хадгална."],
      site: ["Сайтын хаяг", "Имэйл доторх холбоос болон Google-д харагдах хаяг."],
      retries: ["Давтан илгээлт", "Илгээгдээгүй мэдэгдлийг цаг тутам дахин илгээх цагийн хуваарь."],
    } as Record<keyof Status["services"], [string, string]>,
    recipients: (n: number) => `Мэдэгдэл хүлээн авагч: ${n}`,
    when: "Хэзээ", channel: "Суваг", to: "Хэнд", subject: "Гарчиг", status: "Төлөв", about: "Холбогдох", retry: "Дахин илгээх", failedOnly: "Зөвхөн илгээгдээгүй",
    none: "Мессеж алга.", auto: "Автомат", staffMade: "Ажилтан бичсэн", retried: "Дахин илгээлээ.",
    statuses: { sent: "Илгээгдсэн", failed: "Илгээгдээгүй", pending: "Хүлээгдэж байна" } as Record<string, string>,
    search: "Хайх (хүн, үйлдэл, дугаар)", showAll: "Системийн бичлэгийг ч харуулах", who: "Хэн", action: "Үйлдэл", item: "Юу", detail: "Дэлгэрэнгүй", noAudit: "Бүртгэл алга.",
  },
  en: {
    title: "Settings", intro: "Company details, connected services, sent messages and who changed what, in one place.",
    tabs: { company: "Company details", integrations: "Integrations", messages: "Sent messages", audit: "Audit log" },
    phone: "Phone", email: "Email", addressMn: "Address (Mongolian)", addressEn: "Address (English)", save: "Save", saving: "Saving…", saved: "Saved. The site footer shows it at once.",
    companyHelp: "Shown in the site footer and the contact details. Leave a field empty to show the built-in text.",
    loading: "Loading…", failed: "Could not load.", ready: "Connected", missing: "Not set up", test: "Send a test", testing: "Sending…",
    testSent: (to: string) => `Test message sent to ${to}`,
    services: {
      database: ["Database", "Requests and content are stored here. Detail: how many migrations are applied."],
      email: ["Email (Resend)", "Sends offers, notifications and staff emails."],
      sms: ["SMS", "Sends SMS alerts to staff. In test mode until the operator's details arrive."],
      telegram: ["Telegram", "The previous alert channel; stays until SMS is verified."],
      spam: ["Spam protection (Turnstile)", "Keeps robots out of the website forms."],
      storage: ["File storage", "Holds photos, videos and CVs."],
      site: ["Site address", "Used in email links and by Google."],
      retries: ["Retries", "The schedule that resends failed messages every hour."],
    } as Record<keyof Status["services"], [string, string]>,
    recipients: (n: number) => `Alert recipients: ${n}`,
    when: "When", channel: "Channel", to: "To", subject: "Subject", status: "Status", about: "About", retry: "Try again", failedOnly: "Only failed",
    none: "No messages.", auto: "Automatic", staffMade: "Written by staff", retried: "Tried again.",
    statuses: { sent: "Sent", failed: "Not delivered", pending: "Waiting" } as Record<string, string>,
    search: "Search (person, action, number)", showAll: "Also show the system's own records", who: "Who", action: "Action", item: "What", detail: "Detail", noAudit: "Nothing recorded.",
  },
};

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { cache: "no-store", ...init, headers: { "content-type": "application/json", ...init?.headers } });
  const value = await response.json().catch(() => null) as ({ ok?: boolean; error?: string } & T) | null;
  if (!response.ok || !value?.ok) throw new Error(value?.error ?? "Request failed.");
  return value;
}

/** Owners' settings: company details, the connected services with test buttons, the sent-messages log and the audit log. */
export default function SettingsAdmin({ locale }: { locale: Locale }) {
  const w = words[locale];
  const [view, setView] = useState<View>("company");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState("");

  const [company, setCompany] = useState<{ phone: string; email: string; addressMn: string; addressEn: string } | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [failedOnly, setFailedOnly] = useState(false);
  const [audit, setAudit] = useState<AuditRow[] | null>(null);
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [round, setRound] = useState(0);

  // Each part loads when it is opened (state set from the promise, not synchronously in the effect).
  useEffect(() => {
    let current = true;
    const fail = (cause: unknown) => { if (current) setError(cause instanceof Error ? cause.message : w.failed); };
    if (view === "company") {
      call<{ values: Record<Locale, Record<string, string>> }>("/api/admin/content").then((data) => {
        if (current) setCompany({ phone: data.values.mn.contactPhone ?? data.values.en.contactPhone ?? "", email: data.values.mn.contactEmail ?? data.values.en.contactEmail ?? "", addressMn: data.values.mn.footerAddress ?? "", addressEn: data.values.en.footerAddress ?? "" });
      }).catch(fail);
    } else if (view === "integrations") {
      call<Status>("/api/admin/settings/status").then((data) => { if (current) setStatus(data); }).catch(fail);
    } else if (view === "messages") {
      call<{ items: Message[] }>(`/api/admin/messages${failedOnly ? "?status=failed" : ""}`).then((data) => { if (current) setMessages(data.items); }).catch(fail);
    } else {
      const timer = setTimeout(() => {
        call<{ items: AuditRow[] }>(`/api/admin/audit?q=${encodeURIComponent(query)}${showAll ? "&all=1" : ""}`).then((data) => { if (current) setAudit(data.items); }).catch(fail);
      }, query ? 250 : 0);
      return () => { current = false; clearTimeout(timer); };
    }
    return () => { current = false; };
  }, [view, failedOnly, query, showAll, round, w.failed]);

  const when = (value: string) => new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : "en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ulaanbaatar" }).format(new Date(value));

  async function run(key: string, action: () => Promise<void>) {
    setBusy(key); setError(""); setNotice("");
    try { await action(); } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); } finally { setBusy(""); }
  }

  function saveCompany(event: FormEvent) {
    event.preventDefault();
    if (!company) return;
    void run("company", async () => {
      const shared = { contactPhone: company.phone.trim() || null, contactEmail: company.email.trim() || null };
      await call("/api/admin/content", { method: "PUT", body: JSON.stringify({ locale: "mn", values: { ...shared, footerAddress: company.addressMn.trim() || null } }) });
      await call("/api/admin/content", { method: "PUT", body: JSON.stringify({ locale: "en", values: { ...shared, footerAddress: company.addressEn.trim() || null } }) });
      setNotice(w.saved);
    });
  }

  return (
    <section className="admin-panel admin-users admin-settings">
      <div className="admin-panel-heading"><div><h2>{w.title}</h2><p>{w.intro}</p></div></div>
      <div role="tablist" className="admin-subtabs" aria-label={w.title}>
        {(Object.keys(w.tabs) as View[]).map((item) => <button key={item} type="button" role="tab" aria-selected={view === item} className={view === item ? "btn" : "admin-link"} onClick={() => { setView(item); setError(""); setNotice(""); }}>{w.tabs[item]}</button>)}
      </div>
      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {notice && <p className="admin-alert success" role="status">{notice}</p>}

      {view === "company" && (!company ? <div className="admin-empty">{w.loading}</div> : (
        <form className="admin-form" onSubmit={saveCompany}>
          <p className="admin-panel__help">{w.companyHelp}</p>
          <label>{w.phone}<input type="tel" maxLength={40} value={company.phone} onChange={(event) => setCompany({ ...company, phone: event.target.value })} /></label>
          <label>{w.email}<input type="email" maxLength={120} value={company.email} onChange={(event) => setCompany({ ...company, email: event.target.value })} /></label>
          <label>{w.addressMn}<textarea rows={2} maxLength={300} value={company.addressMn} onChange={(event) => setCompany({ ...company, addressMn: event.target.value })} /></label>
          <label>{w.addressEn}<textarea rows={2} maxLength={300} value={company.addressEn} onChange={(event) => setCompany({ ...company, addressEn: event.target.value })} /></label>
          <div className="admin-form-actions"><button className="btn" type="submit" disabled={busy === "company"}>{busy === "company" ? w.saving : w.save}</button></div>
        </form>
      ))}

      {view === "integrations" && (!status ? <div className="admin-empty">{w.loading}</div> : (
        <>
          <ul className="settings-services">
            {(Object.keys(w.services) as (keyof Status["services"])[]).map((key) => {
              const service = status.services[key];
              const testable = key === "email" || key === "sms" || key === "telegram";
              return (
                <li key={key} className={service.ready ? "is-ready" : "is-missing"}>
                  <div>
                    <strong>{w.services[key][0]}</strong>
                    <small>{w.services[key][1]}</small>
                    {service.detail && <small className="settings-services__detail">{service.detail}</small>}
                  </div>
                  <span className="settings-services__state">{service.ready ? `● ${w.ready}` : `○ ${w.missing}`}</span>
                  {testable && service.ready && (
                    <button type="button" className="admin-link" disabled={busy === key} onClick={() => void run(key, async () => {
                      const result = await call<{ to: string }>("/api/admin/settings/status", { method: "POST", body: JSON.stringify({ channel: key }) });
                      setNotice(w.testSent(result.to));
                    })}>{busy === key ? w.testing : w.test}</button>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="admin-panel__help">{w.recipients(status.alertRecipients)}</p>
        </>
      ))}

      {view === "messages" && (
        <>
          <label className="check"><input type="checkbox" checked={failedOnly} onChange={(event) => { setMessages(null); setFailedOnly(event.target.checked); }} /> {w.failedOnly}</label>
          {!messages ? <div className="admin-empty">{w.loading}</div> : messages.length === 0 ? <div className="admin-empty">{w.none}</div> : (
            <div className="admin-table-wrap"><table className="admin-table">
              <thead><tr><th>{w.when}</th><th>{w.channel}</th><th>{w.to}</th><th>{w.subject}</th><th>{w.status}</th><th /></tr></thead>
              <tbody>{messages.map((item) => (
                <tr key={`${item.source}:${item.id}`}>
                  <td data-label={w.when}>{when(item.at)}<small>{item.source === "auto" ? w.auto : `${w.staffMade} · ${item.by}`}</small></td>
                  <td data-label={w.channel}>{item.channel.toUpperCase()}</td>
                  <td data-label={w.to}>{item.recipient}<small>{item.about}</small></td>
                  <td data-label={w.subject}>{item.subject || "—"}</td>
                  <td data-label={w.status}><span className={`admin-state settings-msg--${item.status}`}>{w.statuses[item.status] ?? item.status}</span>{item.error && <small>{item.error.slice(0, 140)}</small>}</td>
                  <td>{item.source === "auto" && item.status === "failed" && (
                    <button type="button" className="admin-link" disabled={busy === item.id} onClick={() => void run(item.id, async () => {
                      await call("/api/admin/messages", { method: "POST", body: JSON.stringify({ id: Number(item.id) }) });
                      setNotice(w.retried); setMessages(null); setRound((value) => value + 1);
                    })}>{w.retry}</button>
                  )}</td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
        </>
      )}

      {view === "audit" && (
        <>
          <div className="settings-audit-tools">
            <input type="search" placeholder={w.search} value={query} onChange={(event) => setQuery(event.target.value)} aria-label={w.search} />
            <label className="check"><input type="checkbox" checked={showAll} onChange={(event) => setShowAll(event.target.checked)} /> {w.showAll}</label>
          </div>
          {!audit ? <div className="admin-empty">{w.loading}</div> : audit.length === 0 ? <div className="admin-empty">{w.noAudit}</div> : (
            <div className="admin-table-wrap"><table className="admin-table">
              <thead><tr><th>{w.when}</th><th>{w.who}</th><th>{w.action}</th><th>{w.item}</th><th>{w.detail}</th></tr></thead>
              <tbody>{audit.map((row) => (
                <tr key={row.id}>
                  <td data-label={w.when}>{when(row.at)}</td>
                  <td data-label={w.who}>{row.actor}</td>
                  <td data-label={w.action}>{row.action.replace(/_/g, " ")}</td>
                  <td data-label={w.item}>{row.entity}{row.ref && <small>{row.ref}</small>}</td>
                  <td data-label={w.detail}><small className="settings-audit-detail">{row.detail}</small></td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
        </>
      )}
    </section>
  );
}
