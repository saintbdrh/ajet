"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/i18n";
import { formatShortMoment } from "@/lib/format";

// Who is told about what, and a list of the latest messages with their status (owners only).
// SMS texts are edited on the Text screen, group "Staff alerts".

type EventName = "request_received" | "client_approved" | "client_declined" | "flight_confirmed"
  | "shop_order_received" | "partner_inquiry_received" | "investor_inquiry_received";
type Recipient = {
  id: number; name: string; phone: string; email: string; locale: "mn" | "en"; sms: boolean; emailEnabled: boolean;
  events: EventName[]; active: boolean; updatedBy: string; updatedAt: string;
};
type Message = { id: number; quote_id: string | null; event: string; channel: string; recipient: string; status: "pending" | "sent" | "failed"; attempts: number; max_attempts: number; last_error: string; created_at: string; sent_at: string | null };
type Channels = { sms: "off" | "mock" | "operator"; email: boolean; telegram: boolean; legacyEmails: number };
type Draft = Omit<Recipient, "id" | "updatedBy" | "updatedAt"> & { id?: number };

const allEvents: EventName[] = [
  "request_received", "client_approved", "client_declined", "flight_confirmed",
  "shop_order_received", "partner_inquiry_received", "investor_inquiry_received",
];
// Investor enquiries are confidential: a new person gets them only when an owner ticks the box.
const blank: Draft = { name: "", phone: "", email: "", locale: "mn", sms: true, emailEnabled: false, events: allEvents.filter((name) => name !== "investor_inquiry_received"), active: true };

const words = {
  mn: {
    title: "Мэдэгдэл", intro: "Шинэ хүсэлт болон үйлчлүүлэгчийн хариуг хэн авахыг энд сонгоно. SMS-ийн текстийг «Бичвэр» хэсгийн «Ажилтны мэдэгдэл» дээр засна.",
    channels: "Сувгийн төлөв", smsOff: "SMS: холбоогүй (операторын мэдээлэл хүлээгдэж байна)", smsMock: "SMS: туршилтын горим (илгээхгүй, зөвхөн серверт хадгална)", smsOperator: "SMS: оператор",
    emailOn: "И-мэйл: холбогдсон", emailOff: "И-мэйл: холбоогүй", telegramOn: "Telegram: ажиллаж байна (SMS баталгаажсаны дараа унтраана)", telegramOff: "Telegram: унтраасан",
    legacy: "Хүлээн авагч нэмээгүй үед мэдэгдэл тохиргооны И-мэйл хаяг руу очно", pending: "Дахин илгээхийг хүлээж буй", none: "байхгүй",
    add: "Хүлээн авагч нэмэх", edit: "Засах", name: "Нэр", phone: "Утас (+976 болон 8 оронтой)", email: "И-мэйл", language: "Хэл",
    sms: "SMS-ээр", emailOpt: "И-мэйлээр", events: "Аль үйл явдлыг мэдэх", active: "Идэвхтэй", save: "Хадгалах", saving: "Хадгалж байна…", cancel: "Болих",
    saved: "Хадгаллаа.", loading: "Ачаалж байна…", empty: "Хүлээн авагч алга. Шинэ хүсэлтийг И-мэйлээр мэдэгдсээр байна.",
    off: "Идэвхгүй", recent: "Сүүлийн мэдэгдлүүд", when: "Хэзээ", channel: "Суваг", to: "Хэнд", status: "Төлөв", request: "Хүсэлт",
    statuses: { pending: "Дахин оролдоно", sent: "Илгээсэн", failed: "Амжилтгүй" } as Record<string, string>,
    eventNames: { request_received: "Шинэ хүсэлт", client_approved: "Үнийн санал зөвшөөрсөн", client_declined: "Үнийн санал татгалзсан", flight_confirmed: "Захиалга баталгаажсан", shop_order_received: "Merch захиалга", partner_inquiry_received: "Хамтран ажиллах санал", investor_inquiry_received: "Хөрөнгө оруулалтын санал (нууц)" } as Record<EventName, string>,
    langs: { mn: "Монгол", en: "Англи" },
  },
  en: {
    title: "Notifications", intro: "Choose who is told about new requests and client answers. The SMS texts are edited on the Text screen, under \"Staff alerts\".",
    channels: "Channel status", smsOff: "SMS: not connected (waiting for the operator's details)", smsMock: "SMS: test mode (nothing is sent; messages stay on the server)", smsOperator: "SMS: operator",
    emailOn: "Email: connected", emailOff: "Email: not connected", telegramOn: "Telegram: still running (switched off once SMS is verified)", telegramOff: "Telegram: off",
    legacy: "While nobody is listed below, alerts go to the email address in the server settings", pending: "Waiting to be retried", none: "none",
    add: "Add a recipient", edit: "Edit", name: "Name", phone: "Phone (+976 and 8 digits)", email: "Email", language: "Language",
    sms: "By SMS", emailOpt: "By email", events: "Which events", active: "Active", save: "Save", saving: "Saving…", cancel: "Cancel",
    saved: "Saved.", loading: "Loading…", empty: "Nobody listed. New requests still alert by email.",
    off: "Off", recent: "Latest messages", when: "When", channel: "Channel", to: "To", status: "Status", request: "Request",
    statuses: { pending: "Will retry", sent: "Sent", failed: "Failed" } as Record<string, string>,
    eventNames: { request_received: "New request", client_approved: "Quote approved", client_declined: "Quote declined", flight_confirmed: "Booking confirmed", shop_order_received: "Merch order", partner_inquiry_received: "Partnership enquiry", investor_inquiry_received: "Investor enquiry (confidential)" } as Record<EventName, string>,
    langs: { mn: "Mongolian", en: "English" },
  },
};

async function call<T>(init?: RequestInit): Promise<T> {
  const response = await fetch("/api/admin/notifications", { ...init, headers: { "content-type": "application/json", ...init?.headers } });
  const value = await response.json().catch(() => null) as ({ ok?: boolean; error?: string } & T) | null;
  if (!response.ok || !value?.ok) throw new Error(value?.error ?? "Request failed.");
  return value;
}

export default function NotificationsAdmin({ locale }: { locale: Locale }) {
  const w = words[locale];
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [recent, setRecent] = useState<Message[]>([]);
  const [channels, setChannels] = useState<Channels | null>(null);
  const [pending, setPending] = useState(0);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    try {
      const data = await call<{ recipients: Recipient[]; recent: Message[]; channels: Channels; pending: number }>();
      setRecipients(data.recipients); setRecent(data.recent); setChannels(data.channels); setPending(data.pending);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setLoading(false);
    }
  }
  // First load: state is set from the promise callbacks, not synchronously in the effect.
  useEffect(() => {
    let current = true;
    call<{ recipients: Recipient[]; recent: Message[]; channels: Channels; pending: number }>()
      .then((data) => { if (current) { setRecipients(data.recipients); setRecent(data.recent); setChannels(data.channels); setPending(data.pending); } })
      .catch((cause: unknown) => { if (current) setError(cause instanceof Error ? cause.message : String(cause)); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!draft) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await call({ method: "PUT", body: JSON.stringify(draft) });
      setNotice(w.saved); setDraft(null);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  }

  const date = (value: string) => formatShortMoment(value, locale);
  const toggleEvent = (name: EventName) => draft && setDraft({ ...draft, events: draft.events.includes(name) ? draft.events.filter((item) => item !== name) : [...draft.events, name] });
  const smsLine = channels?.sms === "operator" ? w.smsOperator : channels?.sms === "mock" ? w.smsMock : w.smsOff;

  return (
    <section className="admin-panel admin-users">
      <div className="admin-panel-heading"><div><h2>{w.title}</h2><p>{w.intro}</p></div></div>
      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {notice && <p className="admin-alert success" role="status">{notice}</p>}

      {channels && (
        <div className="admin-users-history">
          <h3>{w.channels}</h3>
          <ul>
            <li>{smsLine}</li>
            <li>{channels.email ? w.emailOn : w.emailOff}</li>
            <li>{channels.telegram ? w.telegramOn : w.telegramOff}</li>
            {recipients.length === 0 && channels.legacyEmails > 0 && <li>{w.legacy} ({channels.legacyEmails})</li>}
            <li>{w.pending}: {pending || w.none}</li>
          </ul>
        </div>
      )}

      {draft ? (
        <form className="admin-form" onSubmit={save}>
          <label>{w.name}<input required maxLength={80} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></label>
          <label>{w.phone}<input type="tel" inputMode="tel" autoComplete="off" maxLength={30} value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} placeholder="+976 9911 2233" /></label>
          <label>{w.email}<input type="email" maxLength={254} autoComplete="off" value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} /></label>
          <label>{w.language}<select value={draft.locale} onChange={(event) => setDraft({ ...draft, locale: event.target.value as "mn" | "en" })}>
            {(["mn", "en"] as const).map((code) => <option key={code} value={code}>{w.langs[code]}</option>)}
          </select></label>
          <label className="check"><input type="checkbox" checked={draft.sms} onChange={(event) => setDraft({ ...draft, sms: event.target.checked })} />{w.sms}</label>
          <label className="check"><input type="checkbox" checked={draft.emailEnabled} onChange={(event) => setDraft({ ...draft, emailEnabled: event.target.checked })} />{w.emailOpt}</label>
          <fieldset><legend>{w.events}</legend>
            {allEvents.map((name) => <label className="check" key={name}><input type="checkbox" checked={draft.events.includes(name)} onChange={() => toggleEvent(name)} />{w.eventNames[name]}</label>)}
          </fieldset>
          <label className="check"><input type="checkbox" checked={draft.active} onChange={(event) => setDraft({ ...draft, active: event.target.checked })} />{w.active}</label>
          <button className="btn" type="submit" disabled={busy}>{busy ? w.saving : w.save}</button>
          <button className="admin-link" type="button" onClick={() => setDraft(null)}>{w.cancel}</button>
        </form>
      ) : (
        <button className="btn" type="button" onClick={() => setDraft({ ...blank })}>{w.add}</button>
      )}

      {loading ? <div className="admin-empty">{w.loading}</div> : recipients.length === 0 ? <div className="admin-empty">{w.empty}</div> : (
        <div className="admin-table-wrap"><table className="admin-table">
          <thead><tr><th>{w.name}</th><th>{w.phone.split(" (")[0]}</th><th>{w.events}</th><th /></tr></thead>
          <tbody>{recipients.map((person) => (
            <tr key={person.id}>
              <td data-label={w.name}><strong>{person.name}</strong>{!person.active && <small> · {w.off}</small>}
                <small>{[person.sms && "SMS", person.emailEnabled && w.emailOpt].filter(Boolean).join(" · ")} · {w.langs[person.locale]}</small></td>
              <td data-label={w.phone}>{person.phone || "—"}{person.email && <small>{person.email}</small>}</td>
              <td data-label={w.events}>{person.events.map((name) => w.eventNames[name]).join(", ") || "—"}</td>
              <td><button type="button" className="admin-link" onClick={() => { setNotice(""); setDraft({ id: person.id, name: person.name, phone: person.phone, email: person.email, locale: person.locale, sms: person.sms, emailEnabled: person.emailEnabled, events: person.events, active: person.active }); }}>{w.edit}</button></td>
            </tr>
          ))}</tbody>
        </table></div>
      )}

      {recent.length > 0 && (
        <div className="admin-users-history">
          <h3>{w.recent}</h3>
          <div className="admin-table-wrap"><table className="admin-table">
            <thead><tr><th>{w.when}</th><th>{w.request}</th><th>{w.channel}</th><th>{w.to}</th><th>{w.status}</th></tr></thead>
            <tbody>{recent.map((message) => (
              <tr key={message.id}>
                <td data-label={w.when}>{date(message.created_at)}</td>
                <td data-label={w.request}>{message.quote_id ?? "—"}<small>{w.eventNames[message.event as EventName] ?? message.event}</small></td>
                <td data-label={w.channel}>{message.channel.toUpperCase()}</td>
                <td data-label={w.to}>{message.recipient}</td>
                <td data-label={w.status}><span className="admin-state">{w.statuses[message.status]}</span>
                  {message.status !== "sent" && <small>{message.attempts}/{message.max_attempts}{message.last_error && ` · ${message.last_error}`}</small>}</td>
              </tr>
            ))}</tbody>
          </table></div>
        </div>
      )}
    </section>
  );
}
