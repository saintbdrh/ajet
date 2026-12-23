"use client";

import { useEffect, useState } from "react";
import type { TextLocale } from "@/lib/i18n";
import { serviceName } from "@/lib/journey";
import { formatMonthName } from "@/lib/format";

type Entry = { id: string; date: string; time: string; origin: string; destination: string; name: string; passengers: number; status: string; service: string };

const words = {
  mn: {
    title: "Сарын нислэг", intro: "Сар бүрийн нислэгүүд. Нислэг дээр дарж хүсэлтийг нээнэ.", today: "Өнөөдөр", prev: "Өмнөх сар", next: "Дараах сар",
    loading: "Ачаалж байна…", failed: "Хуваарийг ачаалж чадсангүй.", none: "Энэ сард нислэг алга.",
    days: ["Да", "Мя", "Лх", "Пү", "Ба", "Бя", "Ня"],
    legend: { confirmed: "Баталгаажсан", approved: "Зөвшөөрсөн, баталгаажуулах", pending: "Хүсэлт, санал", completed: "Нисэж дууссан" },
    people: "хүн", list: "Энэ сарын нислэгүүд",
  },
  en: {
    title: "Monthly flights", intro: "Each month's flights. Click a flight to open its request.", today: "Today", prev: "Previous month", next: "Next month",
    loading: "Loading…", failed: "Could not load the calendar.", none: "No flights this month.",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    legend: { confirmed: "Confirmed", approved: "Approved, to confirm", pending: "Request or offer", completed: "Flown" },
    people: "people", list: "This month's flights",
  },
};

const pad = (value: number) => String(value).padStart(2, "0");
const iso = (date: Date) => `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
const todayIso = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ulaanbaatar" });
const tone = (status: string) => (status === "confirmed" ? "confirmed" : status === "completed" ? "completed" : status === "approved" ? "approved" : "pending");

/** A month of flights: confirmed ones solid, approved ones waiting for confirmation outlined, requests and offers dashed. */
export default function FlightCalendar({ locale, onOpen }: { locale: TextLocale; onOpen: (id: string) => void }) {
  const w = words[locale];
  const [month, setMonth] = useState(() => todayIso().slice(0, 7));
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [error, setError] = useState("");

  const first = new Date(`${month}-01T00:00:00Z`);
  const start = new Date(first.getTime() - ((first.getUTCDay() + 6) % 7) * 86_400_000);
  const cells = Array.from({ length: 42 }, (_, index) => new Date(start.getTime() + index * 86_400_000));
  const from = iso(cells[0]);
  const to = iso(cells[41]);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/calendar?from=${from}&to=${to}`, { cache: "no-store" })
      .then((response) => response.json().then((json) => ({ response, value: json as { ok?: boolean; items?: Entry[]; error?: string } })))
      .then(({ response, value }) => {
        if (cancelled) return;
        if (!response.ok || !value.ok || !value.items) { setError(value.error ?? w.failed); return; }
        setEntries(value.items); setError("");
      })
      .catch(() => { if (!cancelled) setError(w.failed); });
    return () => { cancelled = true; };
  }, [from, to, w.failed]);

  const shift = (by: number) => {
    const next = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + by, 1));
    setEntries(null);
    setMonth(iso(next).slice(0, 7));
  };
  const today = todayIso();
  const title = formatMonthName(first.getUTCFullYear(), first.getUTCMonth() + 1, locale);
  const thisMonth = (entries ?? []).filter((entry) => entry.date.startsWith(month));

  return (
    <section className="admin-panel flight-calendar">
      <div className="admin-panel-heading">
        <div><h2>{w.title}</h2><p>{w.intro}</p></div>
        <div className="flight-calendar__nav">
          <button type="button" className="admin-link" onClick={() => shift(-1)} aria-label={w.prev}>‹</button>
          <strong>{title}</strong>
          <button type="button" className="admin-link" onClick={() => shift(1)} aria-label={w.next}>›</button>
          <button type="button" className="admin-link" onClick={() => { setEntries(null); setMonth(today.slice(0, 7)); }}>{w.today}</button>
        </div>
      </div>
      <ul className="flight-calendar__legend">
        {(Object.keys(w.legend) as (keyof typeof w.legend)[]).map((key) => <li key={key} className={`is-${key}`}>{w.legend[key]}</li>)}
      </ul>
      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {!entries && !error && <div className="admin-empty">{w.loading}</div>}
      {entries && (
        <>
          <div className="flight-calendar__grid" role="grid" aria-label={title}>
            {w.days.map((day) => <div key={day} className="flight-calendar__dow" role="columnheader">{day}</div>)}
            {cells.map((cell) => {
              const day = iso(cell);
              const items = entries.filter((entry) => entry.date === day);
              return (
                <div key={day} role="gridcell" className={`flight-calendar__day${day.startsWith(month) ? "" : " is-outside"}${day === today ? " is-today" : ""}`}>
                  <span className="flight-calendar__date">{cell.getUTCDate()}</span>
                  {items.map((entry) => (
                    <button key={entry.id} type="button" className={`flight-calendar__flight is-${tone(entry.status)}`} onClick={() => onOpen(entry.id)} title={`${entry.name} · ${entry.origin} → ${entry.destination}`}>
                      {entry.time && <b>{entry.time}</b>} → {entry.destination} · {entry.passengers}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
          <h3 className="flight-calendar__list-title">{w.list}</h3>
          {thisMonth.length === 0 ? <p className="admin-empty">{w.none}</p> : (
            <ul className="flight-calendar__list">
              {thisMonth.map((entry) => (
                <li key={entry.id}>
                  <button type="button" className={`flight-calendar__flight is-${tone(entry.status)}`} onClick={() => onOpen(entry.id)}>
                    <b>{entry.date}{entry.time && ` · ${entry.time}`}</b> {entry.origin} → {entry.destination} · {entry.name} · {entry.passengers} {w.people} · {serviceName(locale, entry.service as "charter")}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
