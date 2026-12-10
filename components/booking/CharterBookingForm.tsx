"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import LocationPicker from "@/components/booking/LocationPicker";
import TripDates, { TripTime } from "@/components/booking/TripDates";
import RequestChallenge from "@/components/RequestChallenge";
import SubmitButton, { submitState } from "@/components/SubmitButton";
import {
  DEPARTURE_TIMES, internationalCountries, internationalPlace, MAX_PASSENGERS, MAX_STOPS, nightNote, placeKey, routeNames, SEATS_PER_HELICOPTER,
  type CountryId, type FlightLocation, type FlightScope,
} from "@/lib/flight-locations";
import type { Locale } from "@/lib/i18n";
import { flagInvalid, SUCCESS_HOLD_MS } from "@/lib/motion";
import { requestFeedback } from "@/lib/request-feedback";
import { requestId } from "@/lib/request-id";
import { readTrip, saveTrip } from "@/lib/trip-memory";

// The home page flight request (#booking): domestic (any departure in Mongolia, several destinations in order) or international
// (to Russia, China or Kazakhstan), the day and a daylight departure time, 1–16 passengers, the extra services and contact details,
// with the whole request summarised beside it. It sends a request to /api/quote; nothing here is a booking or a price: the team
// confirms route, weather, flight permits, aircraft and price, then replies. Days already fully booked are greyed out (TripDates).
// Other parts of the page can prefill it with the "ajet:booking-prefill" event (see BookingPrefillLink).

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const EXTRAS = ["catering", "transfers", "camper", "photography"] as const;
type Extra = (typeof EXTRAS)[number];
// Each extra's card photo is the "choice-<id>" slot (admin Photos), passed in from components/home/HomeFeatures.
export type ExtraPhoto = { src: string; alt: string; style: CSSProperties; "data-slot": string };
export type ExtraPhotos = Partial<Record<Extra, ExtraPhoto>>;
// The partner shown on a card, under the service name.
const EXTRA_PARTNER: Partial<Record<Extra, string>> = { camper: "The Apollo", photography: "March Nine" };

const text = {
  mn: {
    kicker: "Нислэгийн хүсэлт", title: "Нислэгээ захиалах",
    scope: "Нислэгийн чиглэл", domestic: "Орон нутгийн нислэг", international: "Олон улсын нислэг",
    intlIntro: "Монгол Улсаас хоёр хөрш ОХУ, БНХАУ болон Казахстан руу олон улсын нислэг үйлдэх боломжтой.",
    both: "8-аас олон хүн: та манай хоёр нисдэг тэргээр хоёуланг нь ашиглан нисэнэ (тус бүр 8 суудалтай).",
    country: "Очих улс", city: "Хот, байршил (заавал биш)", cityPh: "Жишээ: Эрхүү",
    from: "Хаанаас", to: "Хаашаа", stop: "Зогсоол", add: "+ Зогсоол нэмэх",
    up: "Дээш зөөх", down: "Доош зөөх", remove: "Хасах", date: "Хэзээ", pax: "Хэдэн хүн",
    time: "Хөөрөх цаг", flexible: "Цаг уян хатан", nightTitle: "Яагаад шөнө нисэхгүй вэ?",
    fewer: "Нэгээр цөөлөх", more: "Нэгээр нэмэх", contact: "Холбоо барих мэдээлэл", name: "Овог нэр", phone: "Утас", email: "И-мэйл", org: "Байгууллага (заавал биш)",
    notes: "Аяллын тэмдэглэл (заавал биш)", notesPh: "Ачаа, тусгай хүсэлт, цагийн хуваарь",
    conditions: "Цаг агаар ба нислэгийн зөвшөөрөл",
    weatherTitle: "Цаг агаар",
    weather: "Нислэг цаг агаараас хамаарна. Хүчтэй салхи, нам үүл, муу харагдац зэрэг нөхцөлд нислэгийг хойшлуулах эсвэл өөр цагт шилжүүлж болох бөгөөд энэ тухай танд урьдчилан мэдэгдэнэ.",
    permitTitle: "Нислэг үйлдэх зөвшөөрөл",
    permit: "Нислэг бүрийг холбогдох байгууллагын нислэгийн зөвшөөрөлтэйгээр үйлдэнэ. Олон улсын нислэг, хилийн бүс, тусгай хамгаалалттай газар болон хотын агаарын зайд буух нислэгт нэмэлт зөвшөөрөл, бичиг баримт (гадаад паспорт, виз гэх мэт) шаардлагатай байж болно. Шаардлагатай зөвшөөрлийг манай баг урьдчилан зохицуулж, танд мэдэгдэнэ.",
    extras: "Нэмэлт үйлчилгээ (заавал биш)",
    extra: {
      catering: { name: "Кейтеринг" },
      transfers: { name: "Хувийн тээвэр" },
      camper: { name: "Явуулын кампер" },
      photography: { name: "Зураг авалт" },
    } as Record<Extra, { name: string }>,
    notConfirmed: "Энэ бол хүсэлт: маршрут, цаг, үнийг манай баг баталгаажуулна.", send: "Хүсэлт илгээх", sending: "Илгээж байна…",
    summary: "Нислэгийн хүсэлт", sFrom: "Хаанаас", sStops: "Очих газрууд", sScope: "Чиглэл", sRoute: "Бүтэн чиглэл", sPax: "Зорчигч", sDate: "Хөөрөх өдөр",
    sTime: "Хөөрөх цаг", sExtras: "Нэмэлт", none: "Үгүй", sContact: "Холбоо барих", notSet: "Чиглэлээ сонгоно уу",
    needFrom: "Хөөрөх байршлаа сонгоно уу.", needStops: "Очих газар бүрээ сонгоно уу.", needCountry: "Очих улсаа сонгоно уу.", sameAsFrom: "Эхний очих газар хөөрөх байршлаас өөр байх ёстой.",
    repeated: "Нэг газар дараалан хоёр удаа орсон байна. Зогсоолоо шалгана уу.", needDate: "Хөөрөх өдрөө сонгоно уу.", pastDate: "Хөөрөх өдөр өнөөдрөөс хойш байх ёстой.",
    needName: "Нэрээ бичнэ үү.", needPhone: "Утасны дугаараа зөв бичнэ үү (жишээ: 9911 2233).", needEmail: "И-мэйл хаягаа зөв бичнэ үү.",
    fullDay: "Энэ өдөр захиалгаар дүүрсэн байна. Өөр өдөр сонгоно уу.",
    okTitle: "Хүсэлтийг хүлээн авлаа", ok: "Таны нислэгийн хүсэлтийг хүлээн авлаа. Манай баг нислэгийн боломж, маршрут болон үнийн мэдээллийг шалган тантай холбогдох болно.",
    reference: "Хүсэлтийн дугаар", again: "Шинэ хүсэлт",
  },
  en: {
    kicker: "Flight request", title: "Book your flight",
    scope: "Flight type", domestic: "Domestic flight", international: "International flight",
    intlIntro: "We fly from Mongolia to our two neighbours, Russia and China, and to Kazakhstan.",
    both: "More than 8 people: your group flies in both of our helicopters (8 seats each).",
    country: "Country", city: "City or place (optional)", cityPh: "For example: Irkutsk",
    from: "From", to: "To", stop: "Stop", add: "+ Add a stop",
    up: "Move up", down: "Move down", remove: "Remove", date: "Departure date", pax: "Passengers",
    time: "Departure time", flexible: "Flexible time", nightTitle: "Why no night flights?",
    fewer: "One fewer", more: "One more", contact: "Contact details", name: "Full name", phone: "Phone", email: "Email", org: "Company (optional)",
    notes: "Travel notes (optional)", notesPh: "Luggage, special requests, timing",
    conditions: "Weather and flight permits",
    weatherTitle: "Weather",
    weather: "Every flight depends on the weather. In strong wind, low cloud or poor visibility the flight may be postponed or moved to another time, and we will tell you in advance.",
    permitTitle: "Flight permits",
    permit: "Every flight operates with a flight permit from the relevant authorities. International flights, border areas, protected areas and landings in city airspace may need additional permits and documents (passport, visa and similar). Our team arranges the permits needed in advance and keeps you informed.",
    extras: "Extra services (optional)",
    extra: {
      catering: { name: "Catering" },
      transfers: { name: "Private transfer" },
      camper: { name: "Mobile camper" },
      photography: { name: "Photography" },
    } as Record<Extra, { name: string }>,
    notConfirmed: "This is a request: our team confirms the route, time and price.", send: "Send request", sending: "Sending…",
    summary: "Flight request", sFrom: "From", sStops: "Destinations", sScope: "Flight", sRoute: "Full route", sPax: "Passengers", sDate: "Departure",
    sTime: "Departure time", sExtras: "Extras", none: "None", sContact: "Contact", notSet: "Choose your route",
    needFrom: "Please choose the departure.", needStops: "Please choose every destination.", needCountry: "Please choose the country.", sameAsFrom: "The first destination must differ from the departure.",
    repeated: "The same place appears twice in a row. Please check the stops.", needDate: "Please choose the departure date.", pastDate: "The departure date cannot be in the past.",
    needName: "Please enter your name.", needPhone: "Please enter a valid phone number (for example 9911 2233).", needEmail: "Please enter a valid email address.",
    fullDay: "That day is fully booked. Please choose another day.",
    okTitle: "Request received", ok: "Your flight request has been received. Our team will review the route, availability, and pricing before contacting you.",
    reference: "Request number", again: "New request",
  },
} as const;

type Stop = { id: string; place: FlightLocation | null };
/**
 * What another part of the page can fill in: chosen places (the hero bar), or destinations by name as custom places (a featured
 * charter), plus the flight type, day, time, passengers and a note. `roundTrip` is accepted from older links and ignored.
 */
export type BookingPrefill = {
  departure?: FlightLocation; places?: FlightLocation[]; stops?: { name: string; region?: string; notes?: string }[];
  scope?: FlightScope; country?: CountryId; city?: string; roundTrip?: boolean; date?: string; returnDate?: string; time?: string; pax?: number; note?: string;
};
export const BOOKING_PREFILL_EVENT = "ajet:booking-prefill";

const localDay = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
// Mongolian dates are written out here: browsers often have no Mongolian date data and would print English.
const mnWeekdays = ["Ням", "Даваа", "Мягмар", "Лхагва", "Пүрэв", "Баасан", "Бямба"];
const prettyDay = (value: string, locale: Locale) => {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00Z`);
  if (locale === "mn") return `${date.getUTCFullYear()} оны ${date.getUTCMonth() + 1}-р сарын ${date.getUTCDate()}, ${mnWeekdays[date.getUTCDay()]}`;
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
};

export default function CharterBookingForm({ locale, replyTime, phone, extraPhotos = {} }: {
  locale: Locale; replyTime: string; phone: { label: string; href: string } | null; extraPhotos?: ExtraPhotos;
}) {
  const t = text[locale];
  const [scope, setScope] = useState<FlightScope>("domestic");
  // The departure starts empty: the visitor chooses it (it is not assumed to be Ulaanbaatar).
  const [departure, setDeparture] = useState<FlightLocation | null>(null);
  const [stops, setStops] = useState<Stop[]>(() => [{ id: "stop-1", place: null }]);
  const [country, setCountry] = useState<CountryId | "">("");
  const [city, setCity] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [pax, setPax] = useState(1);
  const [extras, setExtras] = useState<Extra[]>([]);
  const [form, setForm] = useState({ name: "", phone: "", email: "", org: "", notes: "" });
  const [state, setState] = useState<"idle" | "sending" | "sent" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");
  const [invalid, setInvalid] = useState<string | null>(null);
  const [reference, setReference] = useState("");
  const [attempt, setAttempt] = useState(0);
  const idempotencyKey = useRef<string | null>(null);
  const root = useRef<HTMLFormElement>(null);

  const changed = () => { idempotencyKey.current = null; setMessage(""); setInvalid(null); if (state === "error") setState("idle"); };

  // The visitor's own details from earlier in this tab come back once, after the page has started in the browser: read during the
  // first render they made it differ from the server's HTML (a hydration error) whenever something was remembered.
  useEffect(() => {
    const memory = readTrip();
    if (memory.name || memory.phone || memory.email || memory.org) setForm((current) => ({ ...current, name: memory.name ?? "", phone: memory.phone ?? "", email: memory.email ?? "", org: memory.org ?? "" }));
  }, []);

  // Other parts of the page can fill the form in (the hero bar, the lake charter's button).
  useEffect(() => {
    const apply = (prefill: BookingPrefill) => {
      if (prefill.departure) setDeparture({ ...prefill.departure, id: "departure" });
      if (prefill.date && /^\d{4}-\d{2}-\d{2}$/.test(prefill.date)) setDate(prefill.date);
      if (prefill.time !== undefined) setTime(DEPARTURE_TIMES.includes(prefill.time) ? prefill.time : "");
      if (prefill.pax) setPax(Math.min(Math.max(Math.round(prefill.pax), 1), MAX_PASSENGERS));
      if (prefill.scope) setScope(prefill.scope);
      if (prefill.country) setCountry(prefill.country);
      if (prefill.city !== undefined) setCity(prefill.city);
      if (prefill.places?.length) {
        setStops(prefill.places.slice(0, MAX_STOPS).map((place) => { const id = requestId(); return { id, place: { ...place, id } }; }));
      } else if (prefill.stops?.length) {
        setStops(prefill.stops.slice(0, MAX_STOPS).map((stop) => {
          const id = requestId();
          return { id, place: { id, type: "custom", locationName: stop.name.slice(0, 120), region: stop.region, notes: stop.notes } };
        }));
      }
      if (prefill.note) setForm((current) => ({ ...current, notes: current.notes.includes(prefill.note!) ? current.notes : [prefill.note, current.notes].filter(Boolean).join("\n").slice(0, 900) }));
      idempotencyKey.current = null;
    };
    const onPrefill = (event: Event) => apply((event as CustomEvent<BookingPrefill>).detail ?? {});
    window.addEventListener(BOOKING_PREFILL_EVENT, onPrefill);
    return () => window.removeEventListener(BOOKING_PREFILL_EVENT, onPrefill);
  }, []);

  const setStop = (id: string, place: FlightLocation) => { changed(); setStops((current) => current.map((stop) => (stop.id === id ? { id, place: { ...place, id } } : stop))); };
  const addStop = () => { if (stops.length >= MAX_STOPS) return; changed(); setStops((current) => [...current, { id: requestId(), place: null }]); };
  const removeStop = (id: string) => { if (stops.length <= 1) return; changed(); setStops((current) => current.filter((stop) => stop.id !== id)); };
  const moveStop = (index: number, step: -1 | 1) => {
    const target = index + step;
    if (target < 0 || target >= stops.length) return;
    changed();
    setStops((current) => { const next = [...current]; [next[index], next[target]] = [next[target], next[index]]; return next; });
  };
  const toggleExtra = (id: Extra) => { changed(); setExtras((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id])); };

  const abroad = scope === "international";
  const foreign = abroad && country ? internationalPlace("abroad", country, city, locale) : null;
  const chosen = abroad ? (foreign ? [foreign] : []) : stops.map((stop) => stop.place).filter((place): place is FlightLocation => !!place);
  const route = routeNames(departure, chosen, false);

  function check(): { message: string; field: string } | null {
    if (!departure) return { message: t.needFrom, field: "departure" };
    if (abroad) {
      if (!foreign) return { message: t.needCountry, field: "country" };
    } else {
      const missing = stops.find((stop) => !stop.place);
      if (missing) return { message: t.needStops, field: missing.id };
      const keys = [departure, ...chosen].map(placeKey);
      if (keys[1] === keys[0]) return { message: t.sameAsFrom, field: stops[0].id };
      const repeat = keys.findIndex((key, index) => index > 0 && key === keys[index - 1]);
      if (repeat > 0) return { message: t.repeated, field: stops[repeat - 1].id };
    }
    if (!date) return { message: t.needDate, field: "date" };
    if (date < localDay()) return { message: t.pastDate, field: "date" };
    if (form.name.trim().length < 2) return { message: t.needName, field: "name" };
    if (!/^[0-9+()\-\s]{6,30}$/.test(form.phone.trim())) return { message: t.needPhone, field: "phone" };
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return { message: t.needEmail, field: "email" };
    return null;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending" || state === "sent") return;
    const problem = check();
    if (problem) {
      // The missing field is marked, shaken once and focused (lib/motion.ts); the reason shows under the form.
      setMessage(problem.message); setInvalid(problem.field); setState("error");
      flagInvalid(root.current, `[data-field="${problem.field}"]`);
      return;
    }
    const data = new FormData(event.currentTarget);
    setState("sending"); setMessage("");
    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: idempotencyKey.current ?? (idempotencyKey.current = requestId()),
          locale, service: "charter", extras, scope,
          departure, stops: chosen, tripType: "one-way", date, time, pax,
          name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim(), org: form.org.trim(), notes: form.notes.trim().slice(0, 1000),
          website: data.get("website"), token: data.get("cf-turnstile-response") ?? undefined,
        }),
      });
      const result = (await response.json().catch(() => ({ ok: false }))) as { ok: boolean; id?: string; error?: string };
      if (response.ok && result.ok) {
        saveTrip({ name: form.name.trim() || undefined, phone: form.phone.trim() || undefined, email: form.email.trim() || undefined, org: form.org.trim() || undefined });
        setReference(result.id ?? "");
        // The button shows its check and "Sent" first, then the confirmation replaces the form.
        setState("sent");
        window.setTimeout(() => setState("ok"), SUCCESS_HOLD_MS);
        return;
      }
      if (result.error === "date_unavailable") { setMessage(t.fullDay); setInvalid("date"); flagInvalid(root.current, '[data-field="date"]'); }
      else setMessage(requestFeedback(result.error, result.id, locale));
    } catch {
      setMessage(requestFeedback(undefined, undefined, locale));
    }
    idempotencyKey.current = null;
    setAttempt((value) => value + 1);
    setState("error");
  }

  function reset() {
    setStops([{ id: requestId(), place: null }]); setCountry(""); setCity(""); setDate(""); setTime(""); setPax(1); setExtras([]);
    setForm((current) => ({ ...current, notes: "" })); setReference(""); setState("idle"); idempotencyKey.current = null;
  }

  if (state === "ok") {
    return (
      <div className="bk-done cf-done" role="status">
        <p className="bk-kicker">{t.kicker}</p>
        <h3>{t.okTitle}</h3>
        <p>{t.ok}</p>
        {reference && <p>{t.reference}: <strong>{reference}</strong></p>}
        {replyTime && <p className="bk-muted">{replyTime}</p>}
        <button type="button" className="hb-solid" onClick={reset}>{t.again}</button>
      </div>
    );
  }

  const field = (name: string) => ({ "data-field": name, "aria-invalid": invalid === name || undefined });

  return (
    <div className="bk-layout cf">
      <form ref={root} className="bk-form" onSubmit={submit} noValidate aria-label={t.title}>
        <div className="hb-trip cf-scope" role="group" aria-label={t.scope}>
          <button type="button" aria-pressed={!abroad} onClick={() => { changed(); setScope("domestic"); }}>{t.domestic}</button>
          <button type="button" aria-pressed={abroad} onClick={() => { changed(); setScope("international"); }}>{t.international}</button>
        </div>

        <div className="cf-route">
          <div className="cf-row cf-row--from" data-field="departure">
            <span className="cf-mark" aria-hidden="true" />
            <LocationPicker locale={locale} label={t.from} value={departure} entryId="departure" invalid={invalid === "departure"} onChange={(place) => { changed(); setDeparture(place); }} />
          </div>
          {abroad ? (
            <div className="cf-intl" data-field="country">
              <p className="cf-intl__intro">{t.intlIntro}</p>
              {/* Template pill choice (bk-addons), one country at a time; the chosen country's note shows under it. */}
              <fieldset className="bk-addons cf-countries" data-invalid={invalid === "country" || undefined}>
                <legend>{t.country}</legend>
                <div>
                  {internationalCountries.map((item) => (
                    <button key={item.id} type="button" aria-pressed={country === item.id} onClick={() => { changed(); setCountry(item.id); }}>{item[locale]}</button>
                  ))}
                </div>
              </fieldset>
              {country && <p className="bk-muted">{internationalCountries.find((item) => item.id === country)?.hint[locale]}</p>}
              <div className="bk-fields cf-city"><label>{t.city}<input maxLength={80} value={city} placeholder={t.cityPh} onChange={(event) => { changed(); setCity(event.target.value); }} /></label></div>
            </div>
          ) : (
            <>
              <ol className="cf-stops">
                {stops.map((stop, index) => (
                  <li key={stop.id} className="cf-row" data-field={stop.id}>
                    <span className="cf-mark cf-mark--num" aria-hidden="true">{index + 1}</span>
                    <LocationPicker locale={locale} label={index === 0 ? t.to : `${t.stop} ${index + 1}`} value={stop.place} entryId={stop.id}
                      invalid={invalid === stop.id} onChange={(place) => setStop(stop.id, place)} />
                    <div className="cf-tools">
                      <button type="button" aria-label={`${t.up}: ${index + 1}`} disabled={index === 0} onClick={() => moveStop(index, -1)}>↑</button>
                      <button type="button" aria-label={`${t.down}: ${index + 1}`} disabled={index === stops.length - 1} onClick={() => moveStop(index, 1)}>↓</button>
                      <button type="button" aria-label={`${t.remove}: ${index + 1}`} disabled={stops.length <= 1} onClick={() => removeStop(stop.id)}>×</button>
                    </div>
                  </li>
                ))}
              </ol>
              <button type="button" className="cf-add" onClick={addStop} disabled={stops.length >= MAX_STOPS}>{t.add}</button>
            </>
          )}
        </div>

        <div className="bk-fields cf-when">
          {/* The Claude Design two-month calendar; fully booked days are greyed out (components/booking/TripDates). */}
          <div className="cf-dates" data-field="date">
            <TripDates locale={locale} label={t.date} roundTrip={false} departure={date} returnDate="" passengers={pax} invalid={invalid === "date"}
              onChange={(nextDate) => { changed(); setDate(nextDate); }} />
          </div>
          {/* Departure time: a field that opens the hours, like the date (TripTime); daylight hours only, with the reason in the panel. */}
          <div className="cf-time" data-field="time">
            <TripTime locale={locale} label={t.time} flexible={t.flexible} times={DEPARTURE_TIMES.filter((slot) => slot.endsWith(":00"))} value={time}
              note={nightNote[locale]} onChange={(next) => { changed(); setTime(next); }} />
          </div>
          <div className="cf-pax" role="group" aria-label={t.pax}>
            <span>{t.pax}</span>
            <div className="hb-count__controls">
              <button type="button" aria-label={t.fewer} disabled={pax <= 1} onClick={() => { changed(); setPax(pax - 1); }}>−</button>
              <output aria-live="polite">{pax}</output>
              <button type="button" aria-label={t.more} disabled={pax >= MAX_PASSENGERS} onClick={() => { changed(); setPax(pax + 1); }}>+</button>
            </div>
          </div>
        </div>
        {pax > SEATS_PER_HELICOPTER && <p className="hb-note">{t.both}</p>}

        {/* Extras as four equal photo cards (photo on top, name and partner below); a chosen card gets a gold edge and tick. */}
        <fieldset className="bk-addons cf-extras">
          <legend>{t.extras}</legend>
          <div className="cf-extras__grid">
            {EXTRAS.map((id) => {
              const photo = extraPhotos[id];
              return (
                <button key={id} type="button" className="cf-extra" aria-pressed={extras.includes(id)} onClick={() => toggleExtra(id)}>
                  <span className="cf-extra__media">
                    {photo && <img src={photo.src} style={photo.style} data-slot={photo["data-slot"]} alt="" loading="lazy" decoding="async" />}
                    <span className="cf-extra__check" aria-hidden="true">
                      <svg viewBox="0 0 16 16" width="14" height="14"><path d="M3.5 8.5 6.5 11.5 12.5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </span>
                  </span>
                  <span className="cf-extra__body">
                    <span className="cf-extra__name">{t.extra[id].name}</span>
                    {EXTRA_PARTNER[id] && <small>{EXTRA_PARTNER[id]}</small>}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <p className="bk-kicker cf-contact">{t.contact}</p>
        <div className="bk-fields">
          <label {...field("name")}>{t.name}<input name="name" autoComplete="name" maxLength={80} value={form.name} onChange={(event) => { changed(); setForm({ ...form, name: event.target.value }); }} /></label>
          <label {...field("phone")}>{t.phone}<input name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={30} placeholder="9911 2233" value={form.phone} onChange={(event) => { changed(); setForm({ ...form, phone: event.target.value }); }} /></label>
          <label {...field("email")}>{t.email}<input name="email" type="email" autoComplete="email" maxLength={120} placeholder="name@example.com" value={form.email} onChange={(event) => { changed(); setForm({ ...form, email: event.target.value }); }} /></label>
          <label>{t.org}<input name="org" autoComplete="organization" maxLength={120} value={form.org} onChange={(event) => { changed(); setForm({ ...form, org: event.target.value }); }} /></label>
        </div>
        <label className="bk-notes">{t.notes}<textarea name="notes" rows={3} maxLength={900} placeholder={t.notesPh} value={form.notes} onChange={(event) => { changed(); setForm({ ...form, notes: event.target.value }); }} /></label>

        {SITE_KEY && <RequestChallenge key={attempt} siteKey={SITE_KEY} />}
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp" />
        <p className="bk-error" aria-live="polite">{state === "error" ? message : ""}</p>
        <div className="bk-send">
          <div className="bk-muted">
            <p>{t.notConfirmed} {replyTime}</p>
            {/* Weather and permits stay one click away instead of two paragraphs in the form. */}
            <details className="cf-conditions">
              <summary>{t.conditions}</summary>
              <p><strong>{t.weatherTitle}.</strong> {t.weather}</p>
              <p><strong>{t.permitTitle}.</strong> {t.permit}</p>
            </details>
          </div>
          <SubmitButton className="hb-go bk-send__button" state={submitState(state)} locale={locale}>{t.send}</SubmitButton>
        </div>
      </form>

      <aside className="bk-summary cf-summary" aria-label={t.summary} aria-live="polite">
        <p className="bk-kicker">{t.summary}</p>
        <p className="bk-summary__route">{route.length > 1 ? route.join(" → ") : departure?.locationName ?? t.notSet}</p>
        {/* Only what has been chosen: an empty summary is one line, not a column of "not chosen". */}
        <dl>
          <div><dt>{t.sScope}</dt><dd>{abroad ? t.international : t.domestic}</dd></div>
          {chosen.length > 1 && <div><dt>{t.sStops}</dt><dd><ol>{chosen.map((place) => <li key={place.id}>{place.locationName}</li>)}</ol></dd></div>}
          {date && <div><dt>{t.sDate}</dt><dd>{prettyDay(date, locale)}</dd></div>}
          {time && <div><dt>{t.sTime}</dt><dd>{time}</dd></div>}
          <div><dt>{t.sPax}</dt><dd>{pax}</dd></div>
          {extras.length > 0 && <div><dt>{t.sExtras}</dt><dd>{extras.map((id) => t.extra[id].name).join(", ")}</dd></div>}
          {(form.name.trim() || form.phone.trim()) && <div><dt>{t.sContact}</dt><dd>{[form.name.trim(), form.phone.trim(), form.email.trim()].filter(Boolean).join(" · ")}</dd></div>}
        </dl>
        {phone && <p className="bk-summary__talk"><a className="bk-summary__call" href={phone.href}><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg>{phone.label}</a></p>}
      </aside>
    </div>
  );
}
