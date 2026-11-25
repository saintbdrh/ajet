"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { DateField } from "@/components/DatePicker";
import { readTrip, saveTrip } from "@/lib/trip-memory";
import type { Locale } from "@/lib/i18n";
import type { PlannerPoint } from "@/lib/planner";

export type QuoteBarText = {
  label: string; from: string; to: string; toPlaceholder: string; toRequired: string; when: string; whenPlaceholder: string;
  submit: string; trip: string; oneWay: string; roundTrip: string;
};

/**
 * Home hero quote bar (Figma "From · To · When · Get a price", without the passenger count).
 * It opens the journey planner with the route and date already filled in
 * (the same query the planner shares), where the distance and the passengers are set and the request is sent.
 */
export default function QuoteBar({ locale, places, text }: {
  locale: Locale; places: PlannerPoint[]; text: QuoteBarText;
}) {
  const router = useRouter();
  const [fromId, setFromId] = useState(places[0]?.id ?? "");
  const [toId, setToId] = useState("");
  const [date, setDate] = useState("");
  const [missing, setMissing] = useState(false);
  const [roundTrip, setRoundTrip] = useState(true);
  const toSelect = useRef<HTMLSelectElement>(null);

  // Pick up what the visitor already chose in this tab (another request, the planner), once the page is on screen.
  useEffect(() => {
    const memory = readTrip();
    const from = places.find((place) => place.name === memory.from);
    const to = places.find((place) => place.name === memory.to && place.id !== from?.id);
    if (from) setFromId(from.id);
    if (to) setToId(to.id);
    if (memory.date) setDate(memory.date);
  }, [places]);

  /** Writes the current choice to the shared note, with the change that just happened applied. */
  function remember(next: { fromId?: string; toId?: string; date?: string }) {
    const from = places.find((place) => place.id === (next.fromId ?? fromId));
    const to = places.find((place) => place.id === (next.toId ?? toId));
    saveTrip({
      from: from?.name, fromLat: from?.lat, fromLng: from?.lng, to: to?.name, toLat: to?.lat, toLng: to?.lng,
      date: (next.date ?? date) || undefined,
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
      // The number of passengers is chosen in the planner (it carries over from an earlier choice in this tab, else 1).
      roundTrip: String(roundTrip), pax: String(Math.min(Math.max(Math.round(Number(readTrip().pax)) || 1, 1), 8)), waiting: "0", date,
    });
    router.push(`/${locale}/estimate?${query}`);
  }

  return (
    <form className="quote-bar" id="booking" onSubmit={submit} aria-label={text.label}>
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
      {/* The visible hint is the destination box itself; this says it in full to screen readers when it appears. */}
      <span className="sr-only" id="quote-bar-error" role="alert">{missing ? text.toRequired : ""}</span>
      <button className="quote-bar__submit" type="submit">
        <svg viewBox="0 0 24 24" aria-hidden="true" width="24" height="24"><path d="M5 3v11h14m0 0-4-4m4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        {text.submit}
      </button>
      <fieldset className="quote-bar__field quote-bar__trip">
        <legend>{text.trip}</legend>
        <label><input type="radio" name="trip" checked={!roundTrip} onChange={() => setRoundTrip(false)} /> {text.oneWay}</label>
        <label><input type="radio" name="trip" checked={roundTrip} onChange={() => setRoundTrip(true)} /> {text.roundTrip}</label>
      </fieldset>
    </form>
  );
}
