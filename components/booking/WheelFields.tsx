"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { PanelHead, Sheet, usePanel } from "@/components/booking/FieldPanel";
import type { Locale } from "@/lib/i18n";
import { tripTimeText } from "@/lib/text/trip-time";

// Departure time and passengers (hero bar and request form): the scroll wheels of the December 2026 Figma ("Home - Domestic Flights").

/** Height of one row; identity.css (.wheel) uses the same number. */
const ROW = 44;

function Wheel({ label, items, value, onChange, autoFocus }: { label: string; items: readonly string[]; value: string; onChange: (value: string) => void; autoFocus?: boolean }) {
  const box = useRef<HTMLUListElement>(null);
  const target = useRef(0);
  const settle = useRef(0);
  const id = useId();
  const index = Math.max(0, items.indexOf(value));
  const start = useRef({ index, autoFocus });

  const go = (next: number) => {
    const list = box.current;
    if (!list) return;
    target.current = Math.min(list.children.length - 1, Math.max(0, next));
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollTo({ top: target.current * ROW, behavior: still ? "auto" : "smooth" });
  };

  useLayoutEffect(() => {
    const list = box.current;
    if (!list) return;
    target.current = start.current.index;
    list.scrollTop = start.current.index * ROW;
    if (start.current.autoFocus) list.focus({ preventScroll: true });
  }, []);

  // One notch of a mouse wheel is one row (the browser's own step skips two), and the page behind stays where it is.
  useEffect(() => {
    const list = box.current;
    if (!list) return;
    let moved = 0;
    const turn = (event: WheelEvent) => {
      event.preventDefault();
      const delta = event.deltaMode ? event.deltaY * ROW : event.deltaY;
      moved += Math.max(-ROW, Math.min(ROW, delta));
      if (Math.abs(moved) < ROW) return;
      go(target.current + Math.sign(moved));
      moved = 0;
    };
    list.addEventListener("wheel", turn, { passive: false });
    return () => { list.removeEventListener("wheel", turn); window.clearTimeout(settle.current); };
  }, []);

  function onScroll() {
    const list = box.current;
    if (!list) return;
    const at = Math.min(items.length - 1, Math.max(0, Math.round(list.scrollTop / ROW)));
    if (items[at] !== value) onChange(items[at]);
    window.clearTimeout(settle.current);
    settle.current = window.setTimeout(() => { target.current = at; }, 120);
  }
  function onKey(event: KeyboardEvent) {
    const next = { ArrowUp: target.current - 1, ArrowDown: target.current + 1, Home: 0, End: items.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    go(next);
  }

  return (
    <ul ref={box} className="wheel" role="listbox" aria-label={label} tabIndex={0} aria-activedescendant={`${id}-${index}`} onScroll={onScroll} onKeyDown={onKey}>
      {items.map((item, i) => (
        // The wheel itself handles the keyboard (arrow keys, Home, End).
        <li key={item} id={`${id}-${i}`} role="option" aria-selected={i === index} data-away={Math.min(2, Math.abs(i - index))} onClick={() => go(i)}>{item}</li>
      ))}
    </ul>
  );
}

function TimePanel({ locale, title, note, flexible, times, value, onPick, onClose }: {
  locale: Locale; title: string; note?: string; flexible: string; times: readonly string[]; value: string; onPick: (value: string) => void; onClose: () => void;
}) {
  const t = tripTimeText[locale];
  const [time, setTime] = useState(value || (times.includes("09:00") ? "09:00" : times[0]));
  const [hour, minute] = time.split(":");
  const hours = [...new Set(times.map((slot) => slot.slice(0, 2)))];
  const minutesOf = (h: string) => times.filter((slot) => slot.startsWith(`${h}:`)).map((slot) => slot.slice(3));
  const setHour = (next: string) => setTime((now) => { const m = now.slice(3); const free = minutesOf(next); return `${next}:${free.includes(m) ? m : free[0]}`; });
  return (
    <Sheet className="td-pop wheel-pop" label={title} onClose={onClose}>
      <PanelHead title={title} close={t.close} onClose={onClose} />
      <div className="wheel-pop__meta">
        {value ? <button type="button" onClick={() => onPick("")}>{flexible}</button> : <span />}
        <span>{t.clock}</span>
      </div>
      <div className="wheels wheels--time">
        <Wheel label={t.hour} items={hours} value={hour} onChange={setHour} autoFocus />
        <span aria-hidden="true">:</span>
        <Wheel label={t.minute} items={minutesOf(hour)} value={minute} onChange={(next) => setTime((now) => `${now.slice(0, 2)}:${next}`)} />
      </div>
      <button type="button" className="wheel-pop__confirm" onClick={() => onPick(time)}>{t.confirm}</button>
      {note && <p className="wheel-pop__small">{note}</p>}
    </Sheet>
  );
}

/** Departure time. `note`: small print under the button (why there are no night flights). Only the times in `times` can be chosen, so the minute wheel holds the minutes that hour allows. Empty: not chosen. */
export function TimeWheel({ locale, label, note, flexible, times, value, onChange }: {
  locale: Locale; label: string; note?: string; flexible: string; times: readonly string[]; value: string; onChange: (value: string) => void;
}) {
  const { open, setOpen, root } = usePanel();
  const trigger = useRef<HTMLButtonElement>(null);
  const close = () => { setOpen(false); trigger.current?.focus({ preventScroll: true }); };
  return (
    <div className="td" ref={root}>
      <button ref={trigger} type="button" className="lp-trigger td-trigger" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(!open)}>
        <span className="lp-trigger__label">{label}</span>
        <span className={`lp-trigger__value${value ? "" : " is-empty"}`}>{value || tripTimeText[locale].choose}</span>
      </button>
      {open && <TimePanel locale={locale} title={label} note={note} flexible={flexible} times={times} value={value} onPick={(next) => { onChange(next); close(); }} onClose={close} />}
    </div>
  );
}

/** Number of people (or hours, with `unit`), `min` (1) to `max`. The wheel sets the number as it turns; the button, on the phone's sheet only, closes it. */
export function PassengerWheel({ label, title, note, unit, confirm, close: closeLabel, min = 1, max, value, onChange }: {
  label: string; title: string; note?: string; unit?: string; confirm: string; close: string; min?: number; max: number; value: number; onChange: (value: number) => void;
}) {
  const { open, setOpen, root } = usePanel();
  const trigger = useRef<HTMLButtonElement>(null);
  const close = () => { setOpen(false); trigger.current?.focus({ preventScroll: true }); };
  return (
    <div className="td" ref={root}>
      <button ref={trigger} type="button" className="lp-trigger td-trigger" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(!open)}>
        <span className="lp-trigger__label">{label}</span>
        <span className="lp-trigger__value">{unit ? `${value} ${unit}` : value}</span>
      </button>
      {open && (
        <Sheet className="td-pop wheel-pop wheel-pop--narrow" label={title} onClose={close}>
          <PanelHead title={title} close={closeLabel} onClose={close} />
          {note && <p className="wheel-pop__note">{note}</p>}
          <div className="wheels">
            <Wheel label={title} items={Array.from({ length: max - min + 1 }, (_, index) => String(min + index))} value={String(value)} onChange={(next) => onChange(Number(next))} autoFocus />
          </div>
          <button type="button" className="wheel-pop__confirm wheel-pop__confirm--sheet" onClick={close}>{confirm}</button>
        </Sheet>
      )}
    </div>
  );
}
