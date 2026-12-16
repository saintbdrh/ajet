"use client";

import { useRef, useState, type TouchEvent } from "react";
import { PanelHead, Sheet, usePanel } from "@/components/booking/FieldPanel";
import type { Locale } from "@/lib/i18n";
import { useUnavailableDays } from "@/lib/use-unavailable-days";
import { tripDatesText as text } from "@/lib/text/trip-dates";

// The dates of a flight request, in the hero bar and the request form: one field that opens one month (a day closes it); for a round trip the first day picked is the departure and the
// second the return, with the days between shaded; one way picks a single day. Days before today cannot be picked.


const toTime = (value: string) => (value ? new Date(`${value}T00:00:00`).getTime() : null);
const toDay = (time: number) => { const d = new Date(time); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const startOfToday = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };

export default function TripDates({ locale, roundTrip, departure, returnDate, onChange, invalid, label, passengers = 1, closeLabel }: {
  locale: Locale; roundTrip: boolean; departure: string; returnDate: string; onChange: (departure: string, returnDate: string) => void; invalid?: boolean;
  /** The field's name (default "Dates"); the hero bar calls it "When". */
  label?: string;
  /** Group size: 9 to 16 people need both helicopters, so more days can be full for them. */
  passengers?: number;
  /** The panel's close button. */
  closeLabel: string;
}) {
  const t = text[locale];
  const { open, setOpen, root } = usePanel();
  const [offset, setOffset] = useState(0);
  const dep = toTime(departure);
  const ret = roundTrip ? toTime(returnDate) : null;

  const fmt = (time: number) => { const d = new Date(time); return `${t.wd[d.getDay()]} ${d.getDate()} ${t.mon[d.getMonth()]}`; };
  const value = !dep ? t.choose : roundTrip ? `${fmt(dep)} – ${ret ? fmt(ret) : t.returnQ}` : fmt(dep);

  function pick(time: number) {
    if (!roundTrip) { onChange(toDay(time), ""); setOpen(false); return; }
    if (!dep || ret || time < dep) onChange(toDay(time), "");
    else { onChange(toDay(dep), toDay(time)); setOpen(false); }
  }

  // A swipe across the calendar turns the month, like its two arrows.
  const touch = useRef<null | { x: number; y: number }>(null);
  const swipeStart = (event: TouchEvent) => { touch.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; };
  function swipeEnd(event: TouchEvent) {
    const from = touch.current;
    touch.current = null;
    if (!from) return;
    const x = event.changedTouches[0].clientX - from.x, y = event.changedTouches[0].clientY - from.y;
    if (Math.abs(x) > 48 && Math.abs(x) > Math.abs(y) * 1.5) setOffset((now) => Math.max(0, now + (x < 0 ? 1 : -1)));
  }

  // The calendar only renders after a click, in the browser, so "today" is always the visitor's own today.
  const today = open ? startOfToday() : 0;
  const first = open ? new Date(new Date(today).getFullYear(), new Date(today).getMonth() + offset, 1) : null;
  const month = first && { y: first.getFullYear(), m: first.getMonth(), lead: (first.getDay() + 6) % 7, days: new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate() };
  // Days without enough free helicopters for this group are greyed out and cannot be picked (/api/availability).
  const range = month ? [toDay(new Date(month.y, month.m, 1).getTime()), toDay(new Date(month.y, month.m, month.days).getTime())] : [null, null];
  const unavailable = useUnavailableDays(range[0], range[1], passengers);

  const panel = (
    <>
      <PanelHead title={label ?? t.dates} close={closeLabel} onClose={() => setOpen(false)} />
      <div className="hb-months" onTouchStart={swipeStart} onTouchEnd={swipeEnd}>
        <button type="button" className="hb-ghost hb-months__prev" aria-label={t.prev} disabled={offset <= 0} onClick={() => setOffset(Math.max(0, offset - 1))}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M15 6l-6 6 6 6" /></svg>
        </button>
        <button type="button" className="hb-ghost hb-months__next" aria-label={t.next} onClick={() => setOffset(offset + 1)}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M9 6l6 6-6 6" /></svg>
        </button>
        {month && (
          <div className="hb-month">
            <p>{t.months[month.m]} {month.y}</p>
            <div className="hb-days">
              {t.wdShort.map((day) => <span className="hb-wd" key={day}>{day}</span>)}
              {Array.from({ length: month.lead }, (_, index) => <span key={`l${index}`} />)}
              {Array.from({ length: month.days }, (_, index) => {
                const day = index + 1;
                const time = new Date(month.y, month.m, day).getTime();
                const full = unavailable.has(toDay(time));
                const past = time < today || full;
                const end = time === dep || time === ret;
                const ranged = roundTrip && dep !== null && ret !== null && ret !== dep;
                const inRange = ranged && time > dep && time < ret;
                const edge = ranged ? (time === dep ? "start" : time === ret ? "end" : undefined) : undefined;
                return (
                  <span className={`hb-cell${inRange ? " is-range" : ""}${edge ? ` is-${edge}` : ""}`} key={day}>
                    <button type="button" className={`hb-day${end ? " is-selected" : ""}${time === today ? " is-today" : ""}${full ? " is-booked" : ""}`} disabled={past} aria-pressed={end}
                      title={full ? t.booked : undefined}
                      aria-label={`${t.wd[new Date(time).getDay()]} ${day} ${t.months[month.m]} ${month.y}${time === today ? `, ${t.today}` : ""}${full ? `, ${t.booked}` : ""}`} onClick={() => pick(time)}>{day}</button>
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </>
  );

  return (
    <div className="td" ref={root}>
      <button type="button" className="lp-trigger td-trigger" aria-expanded={open} aria-haspopup="dialog" data-invalid={invalid || undefined} onClick={() => setOpen(!open)}>
        <span className="lp-trigger__label">{label ?? t.dates}</span>
        <span className={`lp-trigger__value${dep ? "" : " is-empty"}`}>{value}</span>
      </button>
      {open && <Sheet className="td-pop" label={t.choose} onClose={() => setOpen(false)}>{panel}</Sheet>}
    </div>
  );
}

