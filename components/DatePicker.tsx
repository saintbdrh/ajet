"use client";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import type { Locale } from "@/lib/i18n";
import { useUnavailableDays } from "@/lib/use-unavailable-days";

/* Dates are plain "YYYY-MM-DD" strings in Ulaanbaatar time, matching what the forms already send. */
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (value: string) => { const [y, m, d] = value.split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const addDays = (value: string, days: number) => { const d = parse(value); d.setDate(d.getDate() + days); return iso(d); };
export const ulaanbaatarToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ulaanbaatar" });

const words = {
  mn: { choose: "Огноо сонгох", prev: "Өмнөх сар", next: "Дараагийн сар", flexible: "Уян хатан", morning: "Өглөө", afternoon: "Өдөр", evening: "Орой" },
  en: { choose: "Choose a date", prev: "Previous month", next: "Next month", flexible: "Flexible", morning: "Morning", afternoon: "Afternoon", evening: "Evening" },
};
/* Browsers often ship without Mongolian date names, so they are spelled out here. */
const mnWeekdays = ["Ням", "Даваа", "Мягмар", "Лхагва", "Пүрэв", "Баасан", "Бямба"];
const mnNarrow = ["Ня", "Да", "Мя", "Лх", "Пү", "Ба", "Бя"];
const enDate = (options: Intl.DateTimeFormatOptions, date: Date) => new Intl.DateTimeFormat("en-GB", options).format(date);

export function formatDate(value: string, locale: Locale) {
  if (!value) return "";
  const date = parse(value);
  return locale === "mn"
    ? `${date.getMonth() + 1}-р сарын ${date.getDate()}, ${mnWeekdays[date.getDay()]}`
    : enDate({ weekday: "short", day: "numeric", month: "long" }, date);
}
const monthTitle = (date: Date, locale: Locale) => (locale === "mn" ? `${date.getFullYear()} оны ${date.getMonth() + 1}-р сар` : enDate({ month: "long", year: "numeric" }, date));
const weekdayNames = (locale: Locale) => Array.from({ length: 7 }, (_, i) => (locale === "mn" ? mnNarrow[(i + 1) % 7] : enDate({ weekday: "narrow" }, new Date(2024, 0, 1 + i))));

function Calendar({ value, min, locale, onPick, passengers = 1 }: { value: string; min: string; locale: Locale; onPick: (value: string) => void; passengers?: number }) {
  const w = words[locale];
  const [month, setMonth] = useState(() => (value || min).slice(0, 7));
  const [focus, setFocus] = useState(value || min);
  const grid = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const first = parse(`${month}-01`);
  const lead = (first.getDay() + 6) % 7; // Monday first
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const weekdays = useMemo(() => weekdayNames(locale), [locale]);
  // Days without enough free helicopters for this group (both for 9 to 16 people) cannot be picked (/api/availability).
  const unavailable = useUnavailableDays(`${month}-01`, `${month}-${pad(days)}`, passengers);
  const title = monthTitle(first, locale);
  const canPrev = month > min.slice(0, 7);
  const shift = (delta: number) => { const d = parse(`${month}-01`); d.setMonth(d.getMonth() + delta); setMonth(iso(d).slice(0, 7)); };

  useEffect(() => { if (!moved.current) return; grid.current?.querySelector<HTMLButtonElement>(`[data-day="${focus}"]`)?.focus({ preventScroll: true }); }, [focus]);

  function keys(event: ReactKeyboardEvent) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const next = addDays(focus, step);
    if (next < min) return;
    moved.current = true;
    setFocus(next);
    if (next.slice(0, 7) !== month) setMonth(next.slice(0, 7));
  }

  return (
    <div className="date-calendar">
      <div className="date-calendar__head">
        <button type="button" onClick={() => shift(-1)} disabled={!canPrev} aria-label={w.prev}>‹</button>
        <strong aria-live="polite">{title}</strong>
        <button type="button" onClick={() => shift(1)} aria-label={w.next}>›</button>
      </div>
      <div className="date-calendar__grid" role="grid" ref={grid} onKeyDown={keys}>
        {weekdays.map((day, i) => <span key={i} className="date-calendar__weekday" aria-hidden="true">{day}</span>)}
        {Array.from({ length: lead }, (_, i) => <span key={`gap-${i}`} />)}
        {Array.from({ length: days }, (_, i) => {
          const day = `${month}-${pad(i + 1)}`;
          const full = unavailable.has(day);
          const disabled = day < min || full;
          return (
            <button key={day} type="button" data-day={day} disabled={disabled}
              tabIndex={day === focus ? 0 : -1}
              aria-pressed={day === value}
              aria-label={formatDate(day, locale)}
              className={[day === min ? "is-today" : "", full ? "is-booked" : ""].filter(Boolean).join(" ") || undefined}
              onClick={() => { setFocus(day); onPick(day); }}>{i + 1}</button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Date field: the date is chosen on the calendar only (the client asked for no "today / tomorrow / this Saturday" shortcuts,
 * December 2026). A visually hidden native date input keeps the form's existing validation (required, min) and value handling.
 */
/** `compact`: the field without the calendar icon. */
export function DateField({ label, name, value, onChange, locale, required, inline = false, compact = false, placeholder, passengers = 1 }: {
  label: string; name?: string; value: string; onChange: (value: string) => void; locale: Locale; required?: boolean; inline?: boolean;
  compact?: boolean; placeholder?: string;
  /** Group size: 9 to 16 people need both helicopters, so more days can be full for them. */
  passengers?: number;
}) {
  const w = words[locale];
  const id = useId();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const min = ulaanbaatarToday();

  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => { if (event instanceof KeyboardEvent ? event.key === "Escape" : !box.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, [open]);

  const pick = (day: string) => { onChange(day); if (!inline) setOpen(false); };

  return (
    <div className={`date-field${inline ? " date-field--inline" : ""}${compact ? " date-field--compact" : ""}`} ref={box} role="group" aria-labelledby={`${id}-label`}>
      <span className="date-field__label" id={`${id}-label`}>{label}</span>
      {!inline && (
        <button type="button" className={`date-field__trigger${value ? "" : " is-empty"}`} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          <span className="date-field__value">{value ? formatDate(value, locale) : placeholder ?? w.choose}</span>
          {!compact && (
            <svg className="date-field__icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" />
            </svg>
          )}
        </button>
      )}
      {(inline || open) && <div className={inline ? undefined : "date-field__popover"}><Calendar value={value} min={min} locale={locale} onPick={pick} passengers={passengers} /></div>}
      <input className="date-field__native" type="date" name={name} value={value} min={min} required={required} tabIndex={-1} aria-hidden="true"
        onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

const periods = [
  ["morning", ["07:00", "08:00", "09:00", "10:00", "11:00"]],
  ["afternoon", ["12:00", "13:00", "14:00", "15:00", "16:00"]],
  // Daylight only: no departures after 19:00 (lib/flight-locations.ts DEPARTURE_TIMES, nightNote).
  ["evening", ["17:00", "18:00", "19:00"]],
] as const;

/** Departure time as tappable slots grouped by part of day; empty value means flexible. */
export function TimeField({ label, name, value, onChange, locale }: { label: string; name?: string; value: string; onChange: (value: string) => void; locale: Locale }) {
  const w = words[locale];
  const id = useId();
  const current = periods.find(([, slots]) => (slots as readonly string[]).includes(value))?.[0] ?? "morning";
  const [period, setPeriod] = useState<(typeof periods)[number][0]>(current);
  const slots = periods.find(([key]) => key === period)![1];
  return (
    <div className="time-field" role="group" aria-labelledby={`${id}-label`}>
      <span className="date-field__label" id={`${id}-label`}>{label}</span>
      <div className="time-field__periods">
        <button type="button" aria-pressed={!value} onClick={() => onChange("")}>{w.flexible}</button>
        {periods.map(([key]) => <button key={key} type="button" className={period === key ? "is-active" : undefined} aria-current={period === key ? "true" : undefined} onClick={() => setPeriod(key)}>{w[key]}</button>)}
      </div>
      <div className="time-field__slots">
        {slots.map((slot) => <button key={slot} type="button" aria-pressed={value === slot} onClick={() => onChange(value === slot ? "" : slot)}>{slot}</button>)}
      </div>
      {name && <input type="hidden" name={name} value={value} />}
    </div>
  );
}
