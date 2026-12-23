"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { BOOKING_PREFILL_EVENT, type BookingPrefill } from "@/components/booking/RequestForm";
import LocationPicker from "@/components/booking/LocationPicker";
import OptionPicker from "@/components/booking/OptionPicker";
import TripDates from "@/components/booking/TripDates";
import { PassengerWheel, TimeWheel } from "@/components/booking/WheelFields";
import { DEPARTURE_TIMES, internationalCountries, MAX_PASSENGERS, placeKey, type CountryId, type FlightLocation, type FlightScope } from "@/lib/flight-locations";
import type { Locale } from "@/lib/i18n";
import { flagInvalid } from "@/lib/motion";
import { contactPhones } from "@/lib/phone";
import { locationPickerText } from "@/lib/text/location-picker";
import { quickBookText as text } from "@/lib/text/quick-book";
import { tripTimeText } from "@/lib/text/trip-time";
import { loc } from "@/lib/zh";

// The hero's booking bar (design of December 2026, "Home - Domestic Flights" and "Home - International Flights"): three tabs above a
// white bar, Domestic Flights · International Flights · Call for Inquiries (a phone link), then From · To · When · Take-Off · Passengers
// and the blue "Request a quote". Under it the daylight note and "Choose on a Map", which opens the journey planner.
// Nothing is sent from here: the button opens the full flight request (#booking, a pop-up) filled in, where stops, extras and contact
// details are added (components/booking/RequestForm).


/** `submitLabel`: the main button's wording, editable on the admin Text screen (Opening · Button, `heroCta`). `phone`: the contact
 *  numbers from the Text screen; the first one is the "Call for Inquiries" tab. */
export default function HeroQuickBook({ locale, submitLabel, phone }: { locale: Locale; submitLabel?: string; phone?: string }) {
  const t = text[locale];
  const closeLabel = locationPickerText[locale].close;
  const [scope, setScope] = useState<FlightScope>("domestic");
  const [from, setFrom] = useState<FlightLocation | null>(null);
  const [to, setTo] = useState<FlightLocation | null>(null);
  const [country, setCountry] = useState<CountryId | "">("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [pax, setPax] = useState(1);
  const [problem, setProblem] = useState("");
  const abroad = scope === "international";
  const call = contactPhones(phone)[0];
  const choose = (next: FlightScope) => { setScope(next); setProblem(""); };

  function submit(event: FormEvent) {
    event.preventDefault();
    // The button never goes grey: it says what is missing under it, and the field shakes once and takes focus (lib/motion.ts).
    const form = event.currentTarget as HTMLFormElement;
    if (abroad ? !country : !to) { setProblem(t.needTo); flagInvalid(form); return; }
    if (!abroad && from && to && placeKey(from) === placeKey(to)) { setProblem(t.same); flagInvalid(form); return; }
    setProblem("");
    const shared = { scope, departure: from ?? undefined, date: date || undefined, time: time || undefined, pax };
    const prefill: BookingPrefill = abroad ? { ...shared, country: country as CountryId } : { ...shared, places: to ? [to] : undefined };
    window.dispatchEvent(new CustomEvent<BookingPrefill>(BOOKING_PREFILL_EVENT, { detail: prefill }));
  }

  return (
    <div className="nd-book">
      <div className="nd-book__tabs" role="group" aria-label={t.trip}>
        <button type="button" aria-pressed={!abroad} onClick={() => choose("domestic")}>{t.domestic}</button>
        <button type="button" aria-pressed={abroad} onClick={() => choose("international")}>{t.international}</button>
        {call && <a href={call.href}>{t.call}</a>}
      </div>
      <form className="quote-bar quick-book nd-book__bar" onSubmit={submit} aria-label={t.label} noValidate>
        <div className="quote-bar__field"><LocationPicker locale={locale} label={t.from} value={from} entryId="departure" popular onChange={setFrom} /></div>
        {abroad ? (
          <div className="quote-bar__field">
            <OptionPicker label={t.to} value={country} placeholder={t.country} invalid={!!problem} closeLabel={closeLabel}
              options={internationalCountries.map((item) => ({ value: item.id, label: loc(item, locale), hint: loc(item.hint, locale), flag: `/img/flags/${item.id}.svg` }))}
              onChange={(value) => { setCountry(value as CountryId); setProblem(""); }} />
          </div>
        ) : (
          <div className="quote-bar__field"><LocationPicker locale={locale} label={t.to} value={to} entryId="quick-to" popular invalid={!!problem} onChange={(place) => { setTo(place); setProblem(""); }} /></div>
        )}
        <div className="quote-bar__field quick-book__dates">
          <TripDates locale={locale} label={t.when} roundTrip={false} departure={date} returnDate="" passengers={pax} closeLabel={closeLabel} onChange={(nextDate) => setDate(nextDate)} />
        </div>
        <div className="quote-bar__field">
          <TimeWheel locale={locale} label={t.takeOff} flexible={t.flexible} times={DEPARTURE_TIMES} value={time} onChange={setTime} />
        </div>
        <div className="quote-bar__field">
          <PassengerWheel label={t.passengers} title={t.paxTitle} note={t.paxMax.replace("{max}", String(MAX_PASSENGERS))} confirm={tripTimeText[locale].done} close={closeLabel} max={MAX_PASSENGERS} value={pax} onChange={setPax} />
        </div>
        <button className="quote-bar__submit nd-book__submit" type="submit">{submitLabel?.trim() || t.submit}</button>
        <p className="quick-book__problem" aria-live="polite">{problem}</p>
      </form>
      <div className="nd-book__foot">
        <p>{t.note}</p>
        <Link href={`/${locale}/estimate`} className="nd-book__map">
          {t.map}
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M5 11 11 5M6 5h5v5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </Link>
      </div>
    </div>
  );
}
