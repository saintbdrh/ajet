"use client";

import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";

// The dates of a flight request, with the two-month calendar from the designer's Claude Design "Ajet booking controls" canvas (the same
// calendar and classes as components/home/HeroBooking.tsx): one field; for a round trip the first day picked is the departure and the
// second the return, with the days between shaded; one way picks a single day. Days before today cannot be picked.

const text = {
  mn: {
    dates: "Огноо", choose: "Огноо сонгох", returnQ: "буцах өдөр?", prev: "Өмнөх сар", next: "Дараагийн сар", clear: "Огноо арилгах", done: "Болсон",
    pickDep: "Нисэх өдрөө сонгоно уу", pickRet: "Одоо буцах өдрөө сонгоно уу", today: "өнөөдөр",
    months: ["1-р сар", "2-р сар", "3-р сар", "4-р сар", "5-р сар", "6-р сар", "7-р сар", "8-р сар", "9-р сар", "10-р сар", "11-р сар", "12-р сар"],
    mon: ["1 сар", "2 сар", "3 сар", "4 сар", "5 сар", "6 сар", "7 сар", "8 сар", "9 сар", "10 сар", "11 сар", "12 сар"],
    wd: ["Ня", "Да", "Мя", "Лх", "Пү", "Ба", "Бя"], wdShort: ["Да", "Мя", "Лх", "Пү", "Ба", "Бя", "Ня"],
  },
  en: {
    dates: "Dates", choose: "Choose dates", returnQ: "return?", prev: "Previous month", next: "Next month", clear: "Clear dates", done: "Done",
    pickDep: "Pick a departure day", pickRet: "Now pick the return day", today: "today",
    months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    mon: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    wd: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], wdShort: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
  },
} as const;

const toTime = (value: string) => (value ? new Date(`${value}T00:00:00`).getTime() : null);
const toDay = (time: number) => { const d = new Date(time); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const startOfToday = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };

export default function TripDates({ locale, roundTrip, departure, returnDate, onChange, invalid, label }: {
  locale: Locale; roundTrip: boolean; departure: string; returnDate: string; onChange: (departure: string, returnDate: string) => void; invalid?: boolean;
  /** The field's name (default "Dates"); the hero bar calls it "When". */
  label?: string;
}) {
  const t = text[locale];
  const [open, setOpen] = useState(false);
  const [offset, setOffset] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const dep = toTime(departure);
  const ret = roundTrip ? toTime(returnDate) : null;

  useEffect(() => {
    if (!open) return;
    const element = root.current;
    const outside = (event: MouseEvent) => { if (!element?.contains(event.target as Node)) setOpen(false); };
    // Escape closes the calendar only, not the booking pop-up around it.
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setOpen(false); } };
    document.addEventListener("mousedown", outside);
    element?.addEventListener("keydown", escape);
    return () => { document.removeEventListener("mousedown", outside); element?.removeEventListener("keydown", escape); };
  }, [open]);

  const fmt = (time: number) => { const d = new Date(time); return `${t.wd[d.getDay()]} ${d.getDate()} ${t.mon[d.getMonth()]}`; };
  const value = !dep ? t.choose : roundTrip ? `${fmt(dep)} – ${ret ? fmt(ret) : t.returnQ}` : fmt(dep);

  function pick(time: number) {
    if (!roundTrip) { onChange(toDay(time), ""); setOpen(false); return; }
    if (!dep || ret || time < dep) onChange(toDay(time), "");
    else { onChange(toDay(dep), toDay(time)); setOpen(false); }
  }

  // The calendar only renders after a click, in the browser, so "today" is always the visitor's own today.
  const today = open ? startOfToday() : 0;
  const months = open ? [0, 1].map((i) => {
    const anchor = new Date(today);
    const first = new Date(anchor.getFullYear(), anchor.getMonth() + offset + i, 1);
    const y = first.getFullYear(), m = first.getMonth();
    return { y, m, lead: (first.getDay() + 6) % 7, days: new Date(y, m + 1, 0).getDate() };
  }) : [];

  return (
    <div className="td" ref={root}>
      <button type="button" className="lp-trigger td-trigger" aria-expanded={open} aria-haspopup="dialog" data-invalid={invalid || undefined} onClick={() => setOpen(!open)}>
        <span className="lp-trigger__label">{label ?? t.dates}</span>
        <span className={`lp-trigger__value${dep ? "" : " is-empty"}`}>{value}</span>
      </button>
      {open && (
        <div className="td-pop" role="dialog" aria-label={t.choose}>
          <p className="td-hint">{roundTrip && dep && !ret ? t.pickRet : t.pickDep}</p>
          <div className="hb-months">
            <button type="button" className="hb-ghost hb-months__prev" aria-label={t.prev} disabled={offset <= 0} onClick={() => setOffset(Math.max(0, offset - 1))}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M15 6l-6 6 6 6" /></svg>
            </button>
            <button type="button" className="hb-ghost hb-months__next" aria-label={t.next} onClick={() => setOffset(offset + 1)}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M9 6l6 6-6 6" /></svg>
            </button>
            {months.map((month) => (
              <div className="hb-month" key={`${month.y}-${month.m}`}>
                <p>{t.months[month.m]} {month.y}</p>
                <div className="hb-days">
                  {t.wdShort.map((day) => <span className="hb-wd" key={day}>{day}</span>)}
                  {Array.from({ length: month.lead }, (_, index) => <span key={`l${index}`} />)}
                  {Array.from({ length: month.days }, (_, index) => {
                    const day = index + 1;
                    const time = new Date(month.y, month.m, day).getTime();
                    const past = time < today;
                    const end = time === dep || time === ret;
                    const ranged = roundTrip && dep !== null && ret !== null && ret !== dep;
                    const inRange = ranged && time > dep && time < ret;
                    const edge = ranged ? (time === dep ? "start" : time === ret ? "end" : undefined) : undefined;
                    return (
                      <span className={`hb-cell${inRange ? " is-range" : ""}${edge ? ` is-${edge}` : ""}`} key={day}>
                        <button type="button" className={`hb-day${end ? " is-selected" : ""}${time === today ? " is-today" : ""}`} disabled={past} aria-pressed={end}
                          aria-label={`${t.wd[new Date(time).getDay()]} ${day} ${t.months[month.m]} ${month.y}${time === today ? `, ${t.today}` : ""}`} onClick={() => pick(time)}>{day}</button>
                      </span>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="hb-datefoot">
            <span />
            <div className="hb-datefoot__actions">
              <button type="button" className="hb-link" onClick={() => onChange("", "")}>{t.clear}</button>
              <button type="button" className="hb-solid" onClick={() => setOpen(false)}>{t.done}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
