"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { DateField } from "@/components/DatePicker";
import { readTrip, saveTrip } from "@/lib/trip-memory";
import type { Locale } from "@/lib/i18n";
import type { PlannerPoint } from "@/lib/planner";

export type QuoteBarText = {
  label: string; from: string; to: string; toPlaceholder: string; toRequired: string; when: string; whenPlaceholder: string;
  persons: string; personsPlaceholder: string; submit: string;
};

/**
 * Home hero quote bar (Figma "From · To · When · Persons · Get a price").
 * It opens the journey planner with the route, date and party already filled in
 * (the same query the planner shares), where the distance is shown and the request is sent.
 */
export default function QuoteBar({ locale, places, aircraft, text }: {
  locale: Locale; places: PlannerPoint[]; aircraft: { name: string; seats: number } | null; text: QuoteBarText;
}) {
  const router = useRouter();
  const [fromId, setFromId] = useState(places[0]?.id ?? "");
  const [toId, setToId] = useState("");
  const [date, setDate] = useState("");
  const [pax, setPax] = useState("");
  const [missing, setMissing] = useState(false);
  const toSelect = useRef<HTMLSelectElement>(null);
  const maxSeats = aircraft?.seats ?? 8;

  // Pick up what the visitor already chose in this tab (another request, the planner), once the page is on screen.
  useEffect(() => {
    const memory = readTrip();
    const from = places.find((place) => place.name === memory.from);
    const to = places.find((place) => place.name === memory.to && place.id !== from?.id);
    if (from) setFromId(from.id);
    if (to) setToId(to.id);
    if (memory.date) setDate(memory.date);
    if (memory.pax) setPax(String(Math.min(Number(memory.pax), maxSeats)));
  }, [places, maxSeats]);

  /** Writes the current choice to the shared note, with the change that just happened applied. */
  function remember(next: { fromId?: string; toId?: string; date?: string; pax?: string }) {
    const from = places.find((place) => place.id === (next.fromId ?? fromId));
    const to = places.find((place) => place.id === (next.toId ?? toId));
    saveTrip({
      from: from?.name, fromLat: from?.lat, fromLng: from?.lng, to: to?.name, toLat: to?.lat, toLng: to?.lng,
      date: (next.date ?? date) || undefined, pax: (next.pax ?? pax) || undefined,
    });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const from = places.find((p) => p.id === fromId);
    const to = places.find((p) => p.id === toId);
    if (!to || !from) {
      // Nothing to plan without a destination: say so here instead of opening an empty planner.
      setMissing(true);
      toSelect.current?.focus();
      return;
    }
    const query = new URLSearchParams({
      service: "charter", planner: "1", from: from.name, to: to.name,
      fromLat: String(from.lat), fromLng: String(from.lng), toLat: String(to.lat), toLng: String(to.lng),
      roundTrip: "true", pax: String(Math.min(Math.max(Math.round(Number(pax)) || 1, 1), maxSeats)), waiting: "0", date,
      aircraft: aircraft?.name ?? "",
    });
    router.push(`/${locale}/estimate?${query}`);
  }

  return (
    <form className="quote-bar" onSubmit={submit} aria-label={text.label}>
      <label className="quote-bar__field">
        <span>{text.from}</span>
        <select value={fromId} onChange={(event) => { setFromId(event.target.value); const sameAsTo = event.target.value === toId; if (sameAsTo) setToId(""); remember({ fromId: event.target.value, toId: sameAsTo ? "" : toId }); }}>
          {places.map((place) => <option key={place.id} value={place.id}>{place.name}</option>)}
        </select>
      </label>
      <label className="quote-bar__field">
        <span>{text.to}</span>
        <select ref={toSelect} value={toId} onChange={(event) => { setToId(event.target.value); setMissing(false); remember({ toId: event.target.value }); }} className={toId ? undefined : "is-empty"} aria-invalid={missing || undefined} aria-describedby={missing ? "quote-bar-error" : undefined}>
          <option value="">{missing ? text.toRequired : text.toPlaceholder}</option>
          {places.filter((place) => place.id !== fromId).map((place) => <option key={place.id} value={place.id}>{place.name}</option>)}
        </select>
      </label>
      <div className="quote-bar__field quote-bar__field--date">
        <DateField compact label={text.when} placeholder={text.whenPlaceholder} value={date} onChange={(value) => { setDate(value); remember({ date: value }); }} locale={locale} />
      </div>
      <label className="quote-bar__field">
        <span>{text.persons}</span>
        <input type="number" inputMode="numeric" min={1} max={maxSeats} step={1} placeholder={text.personsPlaceholder} value={pax} onChange={(event) => { setPax(event.target.value); remember({ pax: event.target.value }); }} />
      </label>
      {/* The visible hint is the destination box itself; this says it in full to screen readers when it appears. */}
      <span className="sr-only" id="quote-bar-error" role="alert">{missing ? text.toRequired : ""}</span>
      <button className="quote-bar__submit" type="submit">
        <svg viewBox="0 0 24 24" aria-hidden="true" width="24" height="24"><path d="M5 3v11h14m0 0-4-4m4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        {text.submit}
      </button>
    </form>
  );
}
