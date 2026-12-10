"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { BOOKING_PREFILL_EVENT, type BookingPrefill } from "@/components/booking/CharterBookingForm";
import LocationPicker from "@/components/booking/LocationPicker";
import OptionPicker from "@/components/booking/OptionPicker";
import TripDates, { TripTime } from "@/components/booking/TripDates";
import { DEPARTURE_TIMES, internationalCountries, MAX_PASSENGERS, placeKey, type CountryId, type FlightLocation, type FlightScope } from "@/lib/flight-locations";
import type { Locale } from "@/lib/i18n";
import { flagInvalid } from "@/lib/motion";
import { contactPhones } from "@/lib/phone";

// The hero's booking bar (design of December 2026, "Home - Domestic Flights" and "Home - International Flights"): three tabs above a
// white bar, Domestic Flights · International Flights · Call for Inquiries (a phone link), then From · To · When · Take-Off · Passengers
// and the blue "Request a quote". Under it the daylight note and "Choose on a Map", which opens the journey planner.
// Nothing is sent from here: the button opens the full flight request (#booking, a pop-up) filled in, where stops, extras and contact
// details are added (components/booking/BookingDialog).

const text = {
  mn: {
    label: "Нислэгээ төлөвлөх", trip: "Нислэгийн төрөл", domestic: "Дотоодын нислэг", international: "Олон улсын нислэг", call: "Утсаар лавлах",
    from: "Хаанаас", to: "Хаашаа", country: "Улс сонгох", when: "Хэзээ", takeOff: "Хөөрөх цаг", flexible: "Цаг уян хатан", passengers: "Зорчигч",
    submit: "Үнийн санал авах", needTo: "Хаашаа нисэхээ сонгоно уу.", same: "Хаашаа нь хаанаасаас өөр байх ёстой.",
    note: "Зөвхөн өдрийн цагаар нисэх хүсэлт авна. Шөнийн нислэг хийхгүй; нислэгийн цагийг A-Jet баталгаажуулна.", map: "Газрын зураг дээр сонгох",
  },
  en: {
    label: "Plan your flight", trip: "Flight type", domestic: "Domestic Flights", international: "International Flights", call: "Call for Inquiries",
    from: "From", to: "To", country: "Choose a country", when: "When", takeOff: "Take-Off", flexible: "Flexible time", passengers: "Passengers",
    submit: "Request a quote", needTo: "Please choose where you are flying to.", same: "The destination must differ from the departure.",
    note: "Daylight flight requests only. Night slots are not available; the operating reason and hours require A-Jet confirmation.", map: "Choose on a Map",
  },
} as const;

/** `submitLabel`: the main button's wording, editable on the admin Text screen (Opening · Button, `heroCta`). `phone`: the contact
 *  numbers from the Text screen; the first one is the "Call for Inquiries" tab. */
export default function HeroQuickBook({ locale, submitLabel, phone }: { locale: Locale; submitLabel?: string; phone?: string }) {
  const t = text[locale];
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
        <div className="quote-bar__field"><LocationPicker locale={locale} label={t.from} value={from} entryId="departure" onChange={setFrom} /></div>
        {abroad ? (
          <div className="quote-bar__field">
            <OptionPicker label={t.to} value={country} placeholder={t.country} invalid={!!problem}
              options={internationalCountries.map((item) => ({ value: item.id, label: item[locale], hint: item.hint[locale] }))}
              onChange={(value) => { setCountry(value as CountryId); setProblem(""); }} />
          </div>
        ) : (
          <div className="quote-bar__field"><LocationPicker locale={locale} label={t.to} value={to} entryId="quick-to" invalid={!!problem} onChange={(place) => { setTo(place); setProblem(""); }} /></div>
        )}
        <div className="quote-bar__field quick-book__dates">
          <TripDates locale={locale} label={t.when} roundTrip={false} departure={date} returnDate="" passengers={pax} onChange={(nextDate) => setDate(nextDate)} />
        </div>
        <div className="quote-bar__field">
          <TripTime locale={locale} label={t.takeOff} flexible={t.flexible} times={DEPARTURE_TIMES.filter((slot) => slot.endsWith(":00"))} value={time} onChange={setTime} />
        </div>
        <div className="quote-bar__field">
          <OptionPicker label={t.passengers} value={String(pax)} narrow onChange={(value) => setPax(Number(value))}
            options={Array.from({ length: MAX_PASSENGERS }, (_, index) => ({ value: String(index + 1), label: String(index + 1) }))} />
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
