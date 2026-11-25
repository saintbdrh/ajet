"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import LocationPicker from "@/components/booking/LocationPicker";
import TripDates from "@/components/booking/TripDates";
import RequestChallenge from "@/components/RequestChallenge";
import { administrativePlace, MAX_PASSENGERS, MAX_STOPS, placeKey, routeNames, type FlightLocation } from "@/lib/flight-locations";
import type { Locale } from "@/lib/i18n";
import { requestFeedback } from "@/lib/request-feedback";
import { requestId } from "@/lib/request-id";
import { readTrip, saveTrip } from "@/lib/trip-memory";

// The home page flight request (#booking): any departure in Mongolia, several destinations in order, one-way or round trip, the
// dates, 1–8 passengers and contact details, with the whole route summarised beside it. It sends a request to /api/quote; nothing
// here is a booking or a price: the team confirms route, landing permissions, aircraft, weather and price, then replies.
// Other parts of the page can prefill it with the "ajet:booking-prefill" event (see BookingPrefillLink).

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

const text = {
  mn: {
    kicker: "Нислэгийн хүсэлт", title: "Нислэгээ захиалах", intro: "Хаанаас ч хамаагүй хөөрч, хэдэн ч газар зогсож болно. Чиглэлээ оруулбал манай баг нислэгийн боломж, үнийг шалгаад тантай холбогдоно.",
    trip: "Нислэгийн төрөл", oneWay: "Нэг талдаа", round: "Ирж очих", from: "Хаанаас", to: "Хаашаа", stop: "Зогсоол", add: "+ Зогсоол нэмэх",
    up: "Дээш зөөх", down: "Доош зөөх", remove: "Хасах", returnLeg: "Буцах нислэг", date: "Хэзээ", returnDate: "Буцах өдөр", pax: "Хэдэн хүн",
    fewer: "Нэгээр цөөлөх", more: "Нэгээр нэмэх", contact: "Холбоо барих мэдээлэл", name: "Овог нэр", phone: "Утас", email: "И-мэйл", org: "Байгууллага (заавал биш)",
    notes: "Аяллын тэмдэглэл (заавал биш)", notesPh: "Ачаа, тусгай хүсэлт, цагийн хуваарь",
    notice: "Нислэгийн хөөрөх болон буух байршлыг нислэгийн нөхцөл, аюулгүй ажиллагаа, зөвшөөрөл болон техникийн боломжийг харгалзан баталгаажуулна.",
    notConfirmed: "Энэ нь хүсэлт бөгөөд баталгаажсан захиалга биш.", send: "Хүсэлт илгээх", sending: "Илгээж байна…",
    summary: "Нислэгийн хүсэлт", sFrom: "Хаанаас", sStops: "Очих газрууд", sTrip: "Төрөл", sRoute: "Бүтэн чиглэл", sPax: "Зорчигч", sDate: "Хөөрөх өдөр",
    sReturn: "Буцах өдөр", sContact: "Холбоо барих", sStatus: "Төлөв", pending: "Баталгаажуулалт хүлээгдэж буй", notSet: "Сонгоогүй",
    needFrom: "Хөөрөх байршлаа сонгоно уу.", needStops: "Очих газар бүрээ сонгоно уу.", sameAsFrom: "Эхний очих газар хөөрөх байршлаас өөр байх ёстой.",
    repeated: "Нэг газар дараалан хоёр удаа орсон байна. Зогсоолоо шалгана уу.", needDate: "Хөөрөх өдрөө сонгоно уу.", pastDate: "Хөөрөх өдөр өнөөдрөөс хойш байх ёстой.",
    badReturn: "Буцах өдөр хөөрөх өдрөөс өмнө байж болохгүй.", needName: "Нэрээ бичнэ үү.", needPhone: "Утасны дугаараа зөв бичнэ үү (жишээ: 9911 2233).", needEmail: "И-мэйл хаягаа зөв бичнэ үү.",
    okTitle: "Хүсэлтийг хүлээн авлаа", ok: "Таны нислэгийн хүсэлтийг хүлээн авлаа. Манай баг нислэгийн боломж, маршрут болон үнийн мэдээллийг шалган тантай холбогдох болно.",
    reference: "Хүсэлтийн дугаар", again: "Шинэ хүсэлт",
  },
  en: {
    kicker: "Flight request", title: "Book your flight", intro: "Depart from anywhere and stop as often as you need. Add your route and our team will check availability and price, then contact you.",
    trip: "Trip type", oneWay: "One-way", round: "Round-trip", from: "From", to: "To", stop: "Stop", add: "+ Add a stop",
    up: "Move up", down: "Move down", remove: "Remove", returnLeg: "Return flight", date: "Departure date", returnDate: "Return date", pax: "Passengers",
    fewer: "One fewer", more: "One more", contact: "Contact details", name: "Full name", phone: "Phone", email: "Email", org: "Company (optional)",
    notes: "Travel notes (optional)", notesPh: "Luggage, special requests, timing",
    notice: "Departure and landing locations are subject to operational, safety, and regulatory confirmation.",
    notConfirmed: "This is a request, not a confirmed booking.", send: "Send request", sending: "Sending…",
    summary: "Flight request", sFrom: "From", sStops: "Destinations", sTrip: "Trip", sRoute: "Full route", sPax: "Passengers", sDate: "Departure",
    sReturn: "Return", sContact: "Contact", sStatus: "Status", pending: "Pending confirmation", notSet: "Not chosen",
    needFrom: "Please choose the departure.", needStops: "Please choose every destination.", sameAsFrom: "The first destination must differ from the departure.",
    repeated: "The same place appears twice in a row. Please check the stops.", needDate: "Please choose the departure date.", pastDate: "The departure date cannot be in the past.",
    badReturn: "The return cannot be before the departure.", needName: "Please enter your name.", needPhone: "Please enter a valid phone number (for example 9911 2233).", needEmail: "Please enter a valid email address.",
    okTitle: "Request received", ok: "Your flight request has been received. Our team will review the route, availability, and pricing before contacting you.",
    reference: "Request number", again: "New request",
  },
} as const;

type Stop = { id: string; place: FlightLocation | null };
/**
 * What another part of the page can fill in: chosen places (the hero bar), or destinations by name as custom places (a featured
 * charter), plus the trip type, day, passengers and a note.
 */
export type BookingPrefill = {
  departure?: FlightLocation; places?: FlightLocation[]; stops?: { name: string; region?: string; notes?: string }[];
  roundTrip?: boolean; date?: string; returnDate?: string; pax?: number; note?: string;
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

export default function CharterBookingForm({ locale, replyTime, phone }: { locale: Locale; replyTime: string; phone: { label: string; href: string } | null }) {
  const t = text[locale];
  const [roundTrip, setRoundTrip] = useState(true);
  const [departure, setDeparture] = useState<FlightLocation | null>(() => administrativePlace("departure", "ulaanbaatar", undefined, locale));
  const [stops, setStops] = useState<Stop[]>(() => [{ id: "stop-1", place: null }]);
  const [date, setDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [pax, setPax] = useState(1);
  const [form, setForm] = useState({ name: "", phone: "", email: "", org: "", notes: "" });
  const [primed, setPrimed] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");
  const [invalid, setInvalid] = useState<string | null>(null);
  const [reference, setReference] = useState("");
  const [attempt, setAttempt] = useState(0);
  const idempotencyKey = useRef<string | null>(null);
  const root = useRef<HTMLFormElement>(null);

  const changed = () => { idempotencyKey.current = null; setMessage(""); setInvalid(null); if (state === "error") setState("idle"); };

  // The visitor's own details from earlier in this tab come back once (in the browser only, as on the booking page).
  if (!primed && typeof window !== "undefined") {
    setPrimed(true);
    const memory = readTrip();
    if (memory.name || memory.phone || memory.email || memory.org) setForm((current) => ({ ...current, name: memory.name ?? "", phone: memory.phone ?? "", email: memory.email ?? "", org: memory.org ?? "" }));
  }

  // Other parts of the page can fill the form in (the lake charter's button).
  useEffect(() => {
    const apply = (prefill: BookingPrefill) => {
      if (prefill.departure) setDeparture({ ...prefill.departure, id: "departure" });
      if (prefill.date && /^\d{4}-\d{2}-\d{2}$/.test(prefill.date)) setDate(prefill.date);
      if (prefill.date !== undefined || prefill.returnDate !== undefined) {
        setReturnDate(prefill.returnDate && /^\d{4}-\d{2}-\d{2}$/.test(prefill.returnDate) && (!prefill.date || prefill.returnDate >= prefill.date) ? prefill.returnDate : "");
      }
      if (prefill.pax) setPax(Math.min(Math.max(Math.round(prefill.pax), 1), MAX_PASSENGERS));
      if (prefill.places?.length) {
        setStops(prefill.places.slice(0, MAX_STOPS).map((place) => { const id = requestId(); return { id, place: { ...place, id } }; }));
      } else if (prefill.stops?.length) {
        setStops(prefill.stops.slice(0, MAX_STOPS).map((stop) => {
          const id = requestId();
          return { id, place: { id, type: "custom", locationName: stop.name.slice(0, 120), region: stop.region, notes: stop.notes } };
        }));
      }
      if (prefill.roundTrip !== undefined) setRoundTrip(prefill.roundTrip);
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

  const chosen = stops.map((stop) => stop.place).filter((place): place is FlightLocation => !!place);
  const route = routeNames(departure, chosen, roundTrip);

  function check(): { message: string; field: string } | null {
    if (!departure) return { message: t.needFrom, field: "departure" };
    const missing = stops.find((stop) => !stop.place);
    if (missing) return { message: t.needStops, field: missing.id };
    const keys = [departure, ...chosen].map(placeKey);
    if (keys[1] === keys[0]) return { message: t.sameAsFrom, field: stops[0].id };
    const repeat = keys.findIndex((key, index) => index > 0 && key === keys[index - 1]);
    if (repeat > 0) return { message: t.repeated, field: stops[repeat - 1].id };
    if (!date) return { message: t.needDate, field: "date" };
    if (date < localDay()) return { message: t.pastDate, field: "date" };
    if (roundTrip && returnDate && returnDate < date) return { message: t.badReturn, field: "date" };
    if (form.name.trim().length < 2) return { message: t.needName, field: "name" };
    if (!/^[0-9+()\-\s]{6,30}$/.test(form.phone.trim())) return { message: t.needPhone, field: "phone" };
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return { message: t.needEmail, field: "email" };
    return null;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;
    const problem = check();
    if (problem) {
      setMessage(problem.message); setInvalid(problem.field); setState("error");
      root.current?.querySelector<HTMLElement>(`[data-field="${problem.field}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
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
          locale, service: "charter", extras: [],
          departure, stops: chosen, tripType: roundTrip ? "round-trip" : "one-way", date, returnDate: roundTrip ? returnDate : "", pax,
          name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim(), org: form.org.trim(), notes: form.notes.trim().slice(0, 1000),
          website: data.get("website"), token: data.get("cf-turnstile-response") ?? undefined,
        }),
      });
      const result = (await response.json().catch(() => ({ ok: false }))) as { ok: boolean; id?: string; error?: string };
      if (response.ok && result.ok) {
        saveTrip({ name: form.name.trim() || undefined, phone: form.phone.trim() || undefined, email: form.email.trim() || undefined, org: form.org.trim() || undefined });
        setReference(result.id ?? "");
        setState("ok");
        return;
      }
      setMessage(requestFeedback(result.error, result.id, locale));
    } catch {
      setMessage(requestFeedback(undefined, undefined, locale));
    }
    idempotencyKey.current = null;
    setAttempt((value) => value + 1);
    setState("error");
  }

  function reset() {
    setStops([{ id: requestId(), place: null }]); setDate(""); setReturnDate(""); setPax(1);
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
        <div className="hb-trip" role="group" aria-label={t.trip}>
          <button type="button" aria-pressed={!roundTrip} onClick={() => { changed(); setRoundTrip(false); setReturnDate(""); }}>{t.oneWay}</button>
          <button type="button" aria-pressed={roundTrip} onClick={() => { changed(); setRoundTrip(true); }}>{t.round}</button>
        </div>

        <div className="cf-route">
          <div className="cf-row cf-row--from" data-field="departure">
            <span className="cf-mark" aria-hidden="true" />
            <LocationPicker locale={locale} label={t.from} value={departure} entryId="departure" invalid={invalid === "departure"} onChange={(place) => { changed(); setDeparture(place); }} />
          </div>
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
          {roundTrip && departure && <p className="cf-return"><span aria-hidden="true">↩</span> {t.returnLeg}: {departure.locationName}</p>}
          <button type="button" className="cf-add" onClick={addStop} disabled={stops.length >= MAX_STOPS}>{t.add}</button>
        </div>

        <div className="bk-fields cf-when">
          {/* The Claude Design two-month calendar: departure, and for a round trip the return day (components/booking/TripDates). */}
          <div className="cf-dates" data-field="date">
            <TripDates locale={locale} roundTrip={roundTrip} departure={date} returnDate={returnDate} invalid={invalid === "date" || invalid === "return"}
              onChange={(nextDate, nextReturn) => { changed(); setDate(nextDate); setReturnDate(nextReturn); }} />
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
        <p className="cf-notice">{t.notice}</p>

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
        <p className="bk-error" role="alert">{state === "error" ? message : ""}</p>
        <div className="bk-send">
          <p className="bk-muted">{t.notConfirmed} {replyTime}</p>
          <button type="submit" className="hb-go bk-send__button" disabled={state === "sending"}>{state === "sending" ? t.sending : t.send}</button>
        </div>
      </form>

      <aside className="bk-summary cf-summary" aria-label={t.summary} aria-live="polite">
        <p className="bk-kicker">{t.summary}</p>
        <p className="bk-summary__route">{route.length > 1 ? route.join(" → ") : departure?.locationName ?? t.notSet}</p>
        <dl>
          <div><dt>{t.sFrom}</dt><dd>{departure?.locationName ?? t.notSet}</dd></div>
          <div><dt>{t.sStops}</dt><dd>{chosen.length ? <ol>{chosen.map((place) => <li key={place.id}>{place.locationName}</li>)}</ol> : t.notSet}</dd></div>
          <div><dt>{t.sTrip}</dt><dd>{roundTrip ? t.round : t.oneWay}</dd></div>
          <div><dt>{t.sPax}</dt><dd>{pax}</dd></div>
          <div><dt>{t.sDate}</dt><dd>{prettyDay(date, locale) || t.notSet}</dd></div>
          {roundTrip && <div><dt>{t.sReturn}</dt><dd>{prettyDay(returnDate, locale) || t.notSet}</dd></div>}
          {(form.name.trim() || form.phone.trim()) && <div><dt>{t.sContact}</dt><dd>{[form.name.trim(), form.phone.trim(), form.email.trim()].filter(Boolean).join(" · ")}</dd></div>}
          <div><dt>{t.sStatus}</dt><dd>{t.pending}</dd></div>
        </dl>
        {phone && <p className="bk-summary__talk"><a href={phone.href}>{phone.label}</a></p>}
      </aside>
    </div>
  );
}
