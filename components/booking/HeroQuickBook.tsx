"use client";

import { useState, type FormEvent } from "react";
import { BOOKING_PREFILL_EVENT, type BookingPrefill } from "@/components/booking/CharterBookingForm";
import LocationPicker from "@/components/booking/LocationPicker";
import TripDates from "@/components/booking/TripDates";
import { administrativePlace, MAX_PASSENGERS, placeKey, type FlightLocation } from "@/lib/flight-locations";
import type { Locale } from "@/lib/i18n";

// The hero's booking bar from the Figma design: From · To · When · Persons · Get a price, with the trip type above. From and To use the
// nationwide place picker. "Get a price" does not send anything: it opens the full flight request (#booking, a pop-up) filled in, where
// more stops, the return date and contact details are added.

const text = {
  mn: {
    label: "Нислэгээ төлөвлөх", trip: "Нислэгийн төрөл", oneWay: "Нэг талдаа", round: "Ирж очих", from: "Хаанаас", to: "Хаашаа",
    when: "Хэзээ", persons: "Хэдэн хүн", submit: "Үнэ авах", needTo: "Хаашаа нисэхээ сонгоно уу.", same: "Хаашаа нь хаанаасаас өөр байх ёстой.",
  },
  en: {
    label: "Plan your flight", trip: "Trip type", oneWay: "One-way", round: "Round-trip", from: "From", to: "To",
    when: "When", persons: "Persons", submit: "Get a price", needTo: "Please choose where you are flying to.", same: "The destination must differ from the departure.",
  },
} as const;

export default function HeroQuickBook({ locale }: { locale: Locale }) {
  const t = text[locale];
  const [roundTrip, setRoundTrip] = useState(true);
  const [from, setFrom] = useState<FlightLocation | null>(() => administrativePlace("departure", "ulaanbaatar", undefined, locale));
  const [to, setTo] = useState<FlightLocation | null>(null);
  const [date, setDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [pax, setPax] = useState(1);
  const [problem, setProblem] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!to) { setProblem(t.needTo); return; }
    if (from && placeKey(from) === placeKey(to)) { setProblem(t.same); return; }
    setProblem("");
    const prefill: BookingPrefill = { departure: from ?? undefined, places: [to], date: date || undefined, returnDate: roundTrip ? returnDate || undefined : undefined, pax, roundTrip };
    // Fills in the full request and opens it as a pop-up (components/booking/BookingDialog).
    window.dispatchEvent(new CustomEvent<BookingPrefill>(BOOKING_PREFILL_EVENT, { detail: prefill }));
  }

  return (
    <form className="quote-bar quick-book" onSubmit={submit} aria-label={t.label} noValidate>
      {/* Trip type as two buttons; the chosen one is filled, and both are large enough to tap on a phone. */}
      <div className="quote-bar__field quote-bar__trip quick-book__trip" role="group" aria-label={t.trip}>
        <span className="quick-book__trip-label">{t.trip}</span>
        <button type="button" aria-pressed={!roundTrip} onClick={() => { setRoundTrip(false); setReturnDate(""); }}>{t.oneWay}</button>
        <button type="button" aria-pressed={roundTrip} onClick={() => setRoundTrip(true)}>{t.round}</button>
      </div>
      <div className="quote-bar__field"><LocationPicker locale={locale} label={t.from} value={from} entryId="departure" onChange={setFrom} /></div>
      <div className="quote-bar__field"><LocationPicker locale={locale} label={t.to} value={to} entryId="quick-to" invalid={!!problem} onChange={(place) => { setTo(place); setProblem(""); }} /></div>
      {/* The Claude Design two-month calendar (components/booking/TripDates); it opens under the bar. */}
      <div className="quote-bar__field quick-book__dates">
        <TripDates locale={locale} label={t.when} roundTrip={roundTrip} departure={date} returnDate={returnDate}
          onChange={(nextDate, nextReturn) => { setDate(nextDate); setReturnDate(nextReturn); }} />
      </div>
      <label className="quote-bar__field">
        <span>{t.persons}</span>
        <select value={pax} onChange={(event) => setPax(Number(event.target.value))}>
          {Array.from({ length: MAX_PASSENGERS }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}
        </select>
      </label>
      <button className="quote-bar__submit" type="submit">
        <svg viewBox="0 0 24 24" aria-hidden="true" width="24" height="24"><path d="M5 3v11h14m0 0-4-4m4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        {t.submit}
      </button>
      <p className="quick-book__problem" role="alert">{problem}</p>
    </form>
  );
}
