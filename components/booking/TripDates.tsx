"use client";

import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { useUnavailableDays } from "@/lib/use-unavailable-days";
import { tripDatesText as text } from "@/lib/text/trip-dates";
import { tripTimeText as timeText } from "@/lib/text/trip-time";

// The dates of a flight request, with the two-month calendar from the designer's Claude Design "Ajet booking controls" canvas (the same
// calendar and classes as the hero booking bar): one field; for a round trip the first day picked is the departure and the
// second the return, with the days between shaded; one way picks a single day. Days before today cannot be picked.


const toTime = (value: string) => (value ? new Date(`${value}T00:00:00`).getTime() : null);
const toDay = (time: number) => { const d = new Date(time); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const startOfToday = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };

/** A field's panel: open state, closed by a click outside or Escape (Escape closes the panel only, not the booking pop-up around it). */
function usePanel() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const element = root.current;
    const outside = (event: MouseEvent) => { if (!element?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setOpen(false); } };
    document.addEventListener("mousedown", outside);
    element?.addEventListener("keydown", escape);
    return () => { document.removeEventListener("mousedown", outside); element?.removeEventListener("keydown", escape); };
  }, [open]);
  return { open, setOpen, root };
}

export default function TripDates({ locale, roundTrip, departure, returnDate, onChange, invalid, label, passengers = 1 }: {
  locale: Locale; roundTrip: boolean; departure: string; returnDate: string; onChange: (departure: string, returnDate: string) => void; invalid?: boolean;
  /** The field's name (default "Dates"); the hero bar calls it "When". */
  label?: string;
  /** Group size: 9 to 16 people need both helicopters, so more days can be full for them. */
  passengers?: number;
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

  // The calendar only renders after a click, in the browser, so "today" is always the visitor's own today.
  const today = open ? startOfToday() : 0;
  const months = open ? [0, 1].map((i) => {
    const anchor = new Date(today);
    const first = new Date(anchor.getFullYear(), anchor.getMonth() + offset + i, 1);
    const y = first.getFullYear(), m = first.getMonth();
    return { y, m, lead: (first.getDay() + 6) % 7, days: new Date(y, m + 1, 0).getDate() };
  }) : [];
  // Days without enough free helicopters for this group are greyed out and cannot be picked (/api/availability).
  const range = months.length ? [toDay(new Date(months[0].y, months[0].m, 1).getTime()), toDay(new Date(months[1].y, months[1].m, months[1].days).getTime())] : [null, null];
  const unavailable = useUnavailableDays(range[0], range[1], passengers);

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
            ))}
          </div>
          <div className="hb-datefoot">
            <span className="td-legend"><span className="td-legend__swatch" aria-hidden="true" />{t.bookedLegend}</span>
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


/**
 * The departure time as a field like TripDates: the box shows the chosen time, and opens a panel with the hours grouped by part of the
 * day (the template's hb-slots pills) and a "flexible" choice. Picking a time closes it. `note` (why there are no night flights) sits
 * under the hours.
 */
export function TripTime({ locale, label, flexible, times, value, onChange, note }: {
  locale: Locale; label: string; flexible: string; times: string[]; value: string; onChange: (value: string) => void; note?: string;
}) {
  const t = timeText[locale];
  const { open, setOpen, root } = usePanel();
  const hour = (slot: string) => Number(slot.slice(0, 2));
  const groups = [times.filter((slot) => hour(slot) < 12), times.filter((slot) => hour(slot) >= 12 && hour(slot) < 17), times.filter((slot) => hour(slot) >= 17)];
  const pick = (slot: string) => { onChange(slot); setOpen(false); };

  return (
    <div className="td tt" ref={root}>
      <button type="button" className="lp-trigger td-trigger" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(!open)}>
        <span className="lp-trigger__label">{label}</span>
        <span className={`lp-trigger__value${value ? "" : " is-empty"}`}>{value || t.choose}</span>
      </button>
      {open && (
        <div className="td-pop tt-pop" role="dialog" aria-label={label}>
          <p className="td-hint">{t.pick}</p>
          <div className="tt-groups">
            {groups.map((slots, index) => slots.length > 0 && (
              <div className="tt-group" role="group" aria-label={t.groups[index]} key={t.groups[index]}>
                <span className="tt-group__name">{t.groups[index]}</span>
                <div className="hb-slots">
                  {slots.map((slot) => <button key={slot} type="button" aria-pressed={value === slot} onClick={() => pick(slot)}>{slot}</button>)}
                </div>
              </div>
            ))}
          </div>
          {note && <p className="hb-note tt-note">{note}</p>}
          <div className="hb-datefoot">
            <div className="hb-slots"><button type="button" aria-pressed={!value} onClick={() => pick("")}>{flexible}</button></div>
            <div className="hb-datefoot__actions"><button type="button" className="hb-solid" onClick={() => setOpen(false)}>{t.done}</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
