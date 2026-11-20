"use client";

import { useEffect, useState } from "react";
import { adminStatusText } from "@/lib/admin-dictionary";
import type { Locale } from "@/lib/i18n";
import type { ActivityEntry, TodayItem, UpcomingFlight } from "@/lib/today";

const words = {
  mn: {
    title: "Өнөөдөр хийх зүйл", intro: "Дарахад тухайн хэсэг нээгдэнэ. Тоо 0 бол тэр хэсэгт хийх зүйл алга.", open: "Нээх", refresh: "Шинэчлэх",
    loading: "Ачаалж байна…", clear: "Одоогоор хийх шаардлагатай зүйл алга. Сайн ажиллаалаа!", failed: "Мэдээллийг ачаалж чадсангүй.",
    items: {
      new_requests: "шинэ хүсэлт, хэн ч хараахан үзээгүй", in_review: "хянаж байгаа хүсэлт",
      waiting_client: "санал илгээсэн, үйлчлүүлэгчийн хариуг хүлээж байна", awaiting_confirmation: "үйлчлүүлэгч зөвшөөрсөн, нислэгийг баталгаажуулах хэрэгтэй",
      flights_soon: "ирэх 7 хоногт баталгаажсан нислэг", new_applications: "шинэ ажлын анкет",
      licences: "дууссан эсвэл 60 хоногт дуусах үнэмлэх", failed_messages: "илгээгдээгүй мэдэгдэл (сүүлийн 14 хоног)",
    } as Record<TodayItem["id"], string>,
    quick: "Шуурхай үйлдэл", newRequest: "Утсаар ирсэн хүсэлт", addCustomer: "Үйлчлүүлэгч нэмэх", editSite: "Сайтыг шууд засах", calendar: "Нислэгийн хуваарь",
    upcoming: "Ирэх 7 хоногийн нислэг", noUpcoming: "Ирэх 7 хоногт нислэг алга.", toConfirm: "баталгаажуулах", people: "хүн",
    activity: "Сүүлийн үйл ажиллагаа", noActivity: "Одоогоор үйл ажиллагаа алга.", received: "Хүсэлт ирсэн",
  },
  en: {
    title: "What to do today", intro: "Click one to open that screen. A 0 means there is nothing to do there.", open: "Open", refresh: "Refresh",
    loading: "Loading…", clear: "Nothing needs your attention right now. Nice work!", failed: "Could not load this.",
    items: {
      new_requests: "new requests nobody has looked at yet", in_review: "requests being reviewed",
      waiting_client: "offers sent, waiting for the client's answer", awaiting_confirmation: "approved by the client; you need to confirm the flight",
      flights_soon: "confirmed flights in the next 7 days", new_applications: "new job applications",
      licences: "licences expired or expiring within 60 days", failed_messages: "messages that failed to send (last 14 days)",
    } as Record<TodayItem["id"], string>,
    quick: "Quick actions", newRequest: "Request by phone", addCustomer: "Add a customer", editSite: "Edit the website", calendar: "Flight calendar",
    upcoming: "Flights in the next 7 days", noUpcoming: "No flights in the next 7 days.", toConfirm: "to confirm", people: "people",
    activity: "Latest activity", noActivity: "Nothing has happened yet.", received: "Request received",
  },
};

/** Plain words for the actions written to the audit log; anything else is shown as it is stored. */
const actionWords: Record<string, { mn: string; en: string }> = {
  route_updated: { mn: "маршрут зассан", en: "edited a route" }, route_deleted: { mn: "маршрут устгасан", en: "deleted a route" },
  email_sent: { mn: "имэйл илгээсэн", en: "sent an email" }, email_template_saved: { mn: "имэйлийн загвар зассан", en: "edited an email template" },
  customer_erased: { mn: "үйлчлүүлэгчийн мэдээлэл устгасан", en: "erased a customer" }, layout_order_saved: { mn: "сайтын дарааллыг өөрчилсөн", en: "rearranged the website" },
  application_erased: { mn: "анкет устгасан", en: "erased an application" }, cv_downloaded: { mn: "CV татсан", en: "downloaded a CV" },
  banner_saved: { mn: "зарлалыг өөрчилсөн", en: "changed the announcement" }, seo_saved: { mn: "хайлтын гарчиг зассан", en: "edited a search title" },
  layout_visibility_saved: { mn: "сайтын хэсэг нуусан/харуулсан", en: "hid or showed a website section" },
  company_created: { mn: "байгууллага нэмсэн", en: "added a company" }, company_updated: { mn: "байгууллага зассан", en: "edited a company" },
  company_deleted: { mn: "байгууллага устгасан", en: "deleted a company" }, customer_created: { mn: "үйлчлүүлэгч нэмсэн", en: "added a customer" },
  customer_updated: { mn: "үйлчлүүлэгч зассан", en: "edited a customer" }, quote_entered: { mn: "утсаар ирсэн хүсэлт бүртгэсэн", en: "recorded a request by phone" },
  message_retried: { mn: "мэдэгдлийг дахин илгээсэн", en: "retried a message" },
};
// Details stored as JSON (before/after snapshots) are for the audit log, not for this short list.
const shortDetail = (detail: string) => !detail || /^[[{]/.test(detail.trim()) ? "" : `: ${detail.slice(0, 80)}`;

type Props = {
  locale: Locale;
  onOpen: (tab: TodayItem["tab"], filter?: string) => void;
  onOpenRequest: (id: string) => void;
  /** Quick actions the person may use; a missing one is not shown. */
  onNewRequest?: () => void;
  onAddCustomer?: () => void;
  onCalendar?: () => void;
  editSiteHref?: string;
};

export default function TodayPanel({ locale, onOpen, onOpenRequest, onNewRequest, onAddCustomer, onCalendar, editSiteHref }: Props) {
  const w = words[locale];
  const [items, setItems] = useState<TodayItem[] | null>(null);
  const [upcoming, setUpcoming] = useState<UpcomingFlight[]>([]);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [error, setError] = useState("");
  const [round, setRound] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/today", { cache: "no-store" })
      .then((response) => response.json().then((json) => ({ response, value: json as { ok?: boolean; items?: TodayItem[]; upcoming?: UpcomingFlight[]; activity?: ActivityEntry[] } })))
      .then(({ response, value }) => {
        if (cancelled) return;
        if (!response.ok || !value.ok || !value.items) { setError(w.failed); return; }
        setItems(value.items); setUpcoming(value.upcoming ?? []); setActivity(value.activity ?? []); setError("");
      })
      .catch(() => { if (!cancelled) setError(w.failed); });
    return () => { cancelled = true; };
  }, [round, w.failed]);

  const when = (value: string) => new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : "en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ulaanbaatar" }).format(new Date(value));
  const day = (value: string) => new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : "en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
  const allClear = items !== null && items.every((item) => item.count === 0 || !item.urgent);
  const showsFlights = items?.some((item) => item.id === "flights_soon") ?? false;

  return (
    <section className="admin-panel admin-today">
      <div className="admin-panel-heading"><div><h2>{w.title}</h2><p>{w.intro}</p></div><button type="button" className="admin-link" onClick={() => setRound((value) => value + 1)}>↻ {w.refresh}</button></div>

      {(onNewRequest || onAddCustomer || onCalendar || editSiteHref) && (
        <div className="admin-today-quick" role="group" aria-label={w.quick}>
          {onNewRequest && <button type="button" className="btn" onClick={onNewRequest}>＋ {w.newRequest}</button>}
          {onCalendar && <button type="button" className="btn ghost" onClick={onCalendar}>▦ {w.calendar}</button>}
          {onAddCustomer && <button type="button" className="btn ghost" onClick={onAddCustomer}>＋ {w.addCustomer}</button>}
          {editSiteHref && <a className="btn ghost" href={editSiteHref}>✎ {w.editSite}</a>}
        </div>
      )}

      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {!items && !error && <div className="admin-empty">{w.loading}</div>}
      {items && allClear && <p className="admin-alert success" role="status">{w.clear}</p>}
      {items && <ul className="admin-today-list">{items.map((item) => (
        <li key={item.id} className={item.count > 0 && item.urgent ? "needs-action" : undefined}>
          <button type="button" onClick={() => onOpen(item.tab, item.filter)}>
            <strong>{item.count}</strong>
            <span>{w.items[item.id]}</span>
            <small>{w.open} ›</small>
          </button>
        </li>
      ))}</ul>}

      {items && (
        <div className="admin-today-columns">
          {showsFlights && (
            <div className="admin-today-box">
              <h3>{w.upcoming}</h3>
              {upcoming.length === 0 ? <p className="admin-empty">{w.noUpcoming}</p> : (
                <ul className="admin-today-flights">
                  {upcoming.map((flight) => (
                    <li key={flight.id}>
                      <button type="button" onClick={() => onOpenRequest(flight.id)}>
                        <b>{day(flight.date)}{flight.time && ` · ${flight.time}`}</b>
                        <span>{flight.origin} → {flight.destination}</span>
                        <small>{flight.name} · {flight.passengers} {w.people}{flight.status === "approved" && ` · ${w.toConfirm}`}</small>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {activity.length > 0 || showsFlights ? (
            <div className="admin-today-box">
              <h3>{w.activity}</h3>
              {activity.length === 0 ? <p className="admin-empty">{w.noActivity}</p> : (
                <ul className="admin-today-activity">
                  {activity.map((entry, index) => (
                    <li key={`${entry.at}-${index}`}>
                      {entry.kind === "status" ? (
                        <button type="button" onClick={() => onOpenRequest(entry.ref)}>
                          <span><b>{entry.name}</b>: {entry.from ? `${adminStatusText(locale, entry.from)} → ${adminStatusText(locale, entry.to)}` : w.received}</span>
                          <small>{when(entry.at)} · {entry.actor}</small>
                        </button>
                      ) : (
                        <div>
                          <span><b>{entry.actor}</b> {actionWords[entry.action]?.[locale] ?? entry.action.replace(/_/g, " ")}{shortDetail(entry.detail)}</span>
                          <small>{when(entry.at)}</small>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
