"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import LocationPicker from "@/components/booking/LocationPicker";
import TripDates from "@/components/booking/TripDates";
import RequestChallenge from "@/components/RequestChallenge";
import { charterServices, resorts, type CharterServiceId } from "@/lib/charter-services";
import { administrativePlace, MAX_PASSENGERS, placeKey, type FlightLocation } from "@/lib/flight-locations";
import type { Locale } from "@/lib/i18n";
import { requestFeedback } from "@/lib/request-feedback";
import { requestId } from "@/lib/request-id";
import { readTrip, saveTrip } from "@/lib/trip-memory";

// One request form per service on the Services cards, in the same Claude Design style as the flight request (pop-up, two-month
// calendar, place picker, pill choices, counters). Each asks only what its service needs, then sends to /api/quote like every other
// request: a request, not a booking; the team confirms availability and price and replies.

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
export const SERVICE_REQUEST_EVENT = "ajet:service-request";

/** A button that opens the request form for one service. */
export function ServiceRequestButton({ serviceId, className, children }: { serviceId: CharterServiceId; className?: string; children: ReactNode }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new CustomEvent<CharterServiceId>(SERVICE_REQUEST_EVENT, { detail: serviceId }))}>
      {children}
    </button>
  );
}

const text = {
  mn: {
    request: "Хүсэлт илгээх", close: "Хаах", contact: "Холбоо барих мэдээлэл", name: "Овог нэр", phone: "Утас", email: "И-мэйл (заавал биш)",
    send: "Хүсэлт илгээх", sending: "Илгээж байна…", notConfirmed: "Энэ нь хүсэлт бөгөөд баталгаажсан захиалга биш.",
    ok: "Таны хүсэлтийг хүлээн авлаа. Манай баг боломж, үнийн мэдээллийг шалгаад тантай холбогдох болно.", okTitle: "Хүсэлтийг хүлээн авлаа", reference: "Хүсэлтийн дугаар",
    needName: "Нэрээ бичнэ үү.", needPhone: "Утасны дугаараа зөв бичнэ үү (жишээ: 9911 2233).", needEmail: "И-мэйл хаягаа зөв бичнэ үү.", needDate: "Огноогоо сонгоно уу.",
    needChoice: "Тэмдэглэсэн сонголтоо хийнэ үү.", needPlace: "Байршлаа сонгоно уу.", samePlace: "Хөөрөх, буух газар өөр байх ёстой.",
    passengers: "Зорчигч", fewer: "Нэгээр цөөлөх", more: "Нэгээр нэмэх", when: "Хэзээ",
    direction: "Чиглэл", toCity: "Нисэх буудлаас хот руу", toAirport: "Хотоос нисэх буудал руу", airportSide: "Нисэх буудлын талд", citySide: "Хотын талд",
    flight: "Онгоцны нислэгийн дугаар, цаг (заавал биш)", flightPh: "Жишээ: OM302, 14:30-д буух",
    pickup: "Хаанаас авах", dropoff: "Хаашаа хүргэх", companions: "Дагалдах хүн", condition: "Өвчтөний байдал, шаардлагатай тоног төхөөрөмж (заавал биш)",
    shootType: "Зураг авалтын төрөл", shootTypes: ["Кино", "Гэрэл зураг", "Арилжааны", "Бусад"], location: "Зураг авах байршил", hours: "Агаарт байх хугацаа",
    hourOptions: ["1 цаг", "2 цаг", "3 цаг", "Өдөржин"], crew: "Багийн гишүүд", brief: "Санаа, хүссэн зураг авалт (заавал биш)",
    route: "Чиглэл", timeOfDay: "Цаг", times: ["Өглөө", "Өдөр", "Нар жаргах үе"],
    occasion: "Ямар үйл явдал вэ", occasions: ["Хурим", "Гэрлэх санал", "Ой, тэмдэглэлт өдөр", "Бусад"], place: "Хаана", guests: "Зочид",
    catering: "Тансаг хоолны үйлчилгээ", yes: "Тийм", no: "Үгүй", wishes: "Хүсэлт, санаа (заавал биш)",
    resort: "Амралтын газар", from: "Хаанаас", trip: "Нислэг", oneWay: "Нэг талдаа", round: "Ирж очих",
  },
  en: {
    request: "Request", close: "Close", contact: "Contact details", name: "Full name", phone: "Phone", email: "Email (optional)",
    send: "Send request", sending: "Sending…", notConfirmed: "This is a request, not a confirmed booking.",
    ok: "Your request has been received. Our team will review availability and pricing before contacting you.", okTitle: "Request received", reference: "Request number",
    needName: "Please enter your name.", needPhone: "Please enter a valid phone number (for example 9911 2233).", needEmail: "Please enter a valid email address.", needDate: "Please choose the date.",
    needChoice: "Please make the highlighted choice.", needPlace: "Please choose the place.", samePlace: "Departure and landing must be different places.",
    passengers: "Passengers", fewer: "One fewer", more: "One more", when: "When",
    direction: "Direction", toCity: "Airport to city", toAirport: "City to airport", airportSide: "Airport side", citySide: "City side",
    flight: "Your airline flight number and time (optional)", flightPh: "For example: OM302, landing 14:30",
    pickup: "Pick-up place", dropoff: "Destination", companions: "People accompanying", condition: "Patient's condition and equipment needed (optional)",
    shootType: "Type of shoot", shootTypes: ["Film", "Photography", "Commercial", "Other"], location: "Shoot location", hours: "Time in the air",
    hourOptions: ["1 hour", "2 hours", "3 hours", "Full day"], crew: "Crew members", brief: "Ideas and shots you want (optional)",
    route: "Route", timeOfDay: "Time of day", times: ["Morning", "Midday", "Sunset"],
    occasion: "The occasion", occasions: ["Wedding", "Proposal", "Anniversary or celebration", "Other"], place: "Where", guests: "Guests",
    catering: "Luxury catering", yes: "Yes", no: "No", wishes: "Wishes and ideas (optional)",
    resort: "Resort", from: "From", trip: "Flight", oneWay: "One-way", round: "Round-trip",
  },
} as const;
type T = (typeof text)[Locale];

function Pills({ label, options, value, onChange, invalid, wide }: {
  label: string; options: readonly string[]; value: string; onChange: (value: string) => void; invalid?: boolean; wide?: boolean;
}) {
  return (
    <div className={`sr-field${wide ? " sr-wide" : ""}`} data-invalid={invalid || undefined}>
      <span className="sr-label">{label}</span>
      <div className="sr-pills" role="group" aria-label={label}>
        {options.map((option) => <button key={option} type="button" aria-pressed={value === option} onClick={() => onChange(option)}>{option}</button>)}
      </div>
    </div>
  );
}

function Counter({ label, value, min, max, onChange, t }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void; t: T }) {
  return (
    <div className="sr-field">
      <span className="sr-label">{label}</span>
      <div className="hb-count__controls sr-count" role="group" aria-label={label}>
        <button type="button" aria-label={t.fewer} disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
        <output aria-live="polite">{value}</output>
        <button type="button" aria-label={t.more} disabled={value >= max} onClick={() => onChange(value + 1)}>+</button>
      </div>
    </div>
  );
}

/** A field label without its "(optional)" ending, for the note the team reads. */
const bare = (label: string) => label.replace(/\s*\([^)]*\)$/, "");

const localDay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

/** The pop-up that holds the form of whichever service was chosen. */
export function ServiceRequestDialog({ locale, replyTime }: { locale: Locale; replyTime: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [serviceId, setServiceId] = useState<CharterServiceId | null>(null);
  const [round, setRound] = useState(0);

  useEffect(() => {
    const onOpen = (event: Event) => {
      setServiceId((event as CustomEvent<CharterServiceId>).detail);
      setRound((value) => value + 1);
      if (dialog.current && !dialog.current.open) dialog.current.showModal();
    };
    window.addEventListener(SERVICE_REQUEST_EVENT, onOpen);
    return () => window.removeEventListener(SERVICE_REQUEST_EVENT, onOpen);
  }, []);

  const service = charterServices.find((item) => item.id === serviceId);
  const facts = service ? service.facts.filter((fact) => fact.label.en !== "Route").map((fact) => fact.value[locale]).join(" · ") : "";
  return (
    <dialog ref={dialog} className="booking-dialog service-dialog" aria-labelledby="service-request-title"
      onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      {service && (
        <div className="booking-dialog__inner">
          <div className="booking-dialog__head">
            <div>
              <p className="eyebrow">{text[locale].request}</p>
              <h2 id="service-request-title">{service.title[locale]}</h2>
              <p className="booking-dialog__intro">{service.tagline[locale]}{facts && <span className="sr-facts">{facts}</span>}</p>
            </div>
            <button type="button" className="booking-dialog__close" aria-label={text[locale].close} onClick={() => dialog.current?.close()}>×</button>
          </div>
          <ServiceRequestForm key={`${service.id}-${round}`} locale={locale} serviceId={service.id} replyTime={replyTime} />
        </div>
      )}
    </dialog>
  );
}

function ServiceRequestForm({ locale, serviceId, replyTime }: { locale: Locale; serviceId: CharterServiceId; replyTime: string }) {
  const t = text[locale];
  const service = charterServices.find((item) => item.id === serviceId)!;
  const ub = () => administrativePlace("from", "ulaanbaatar", undefined, locale);
  const [choice, setChoice] = useState<Record<string, string>>((): Record<string, string> => {
    if (serviceId === "airport-express") return { direction: t.toCity };
    if (serviceId === "resort-transfers") return { trip: t.round };
    return {};
  });
  // Resort flights usually leave from Ulaanbaatar, so it is filled in (and can be changed).
  const [from, setFrom] = useState<FlightLocation | null>(() => (serviceId === "resort-transfers" ? ub() : null));
  const [to, setTo] = useState<FlightLocation | null>(null);
  const [date, setDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [count, setCount] = useState(serviceId === "air-ambulance" ? 0 : 1);
  const [catering, setCatering] = useState("");
  const [detail, setDetail] = useState("");
  const [contact, setContact] = useState(() => {
    const memory = typeof window === "undefined" ? {} : readTrip();
    return { name: memory.name ?? "", phone: memory.phone ?? "", email: memory.email ?? "" };
  });
  const [state, setState] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");
  const [invalid, setInvalid] = useState("");
  const [reference, setReference] = useState("");
  const [attempt, setAttempt] = useState(0);
  const key = useRef<string | null>(null);
  const changed = () => { key.current = null; setMessage(""); setInvalid(""); if (state === "error") setState("idle"); };
  const pick = (field: string) => (value: string) => { changed(); setChoice((current) => ({ ...current, [field]: value })); };
  const roundTrip = serviceId === "resort-transfers" && choice.trip === t.round;
  const airportSites = service.groups?.[0]?.items.map((item) => item[locale]) ?? [];
  const citySites = service.groups?.[1]?.items.map((item) => item[locale]) ?? [];

  /** Checks this service's answers and builds what /api/quote expects, or names the first missing answer. */
  function build(): { body: Record<string, unknown> } | { problem: string; field: string } {
    const title = service.title[locale];
    const lines: string[] = [title];
    const need = (ok: unknown, field: string, problem: string = t.needChoice) => (ok ? null : { problem, field });
    let body: Record<string, unknown> = {};
    switch (serviceId) {
      case "airport-express": {
        const miss = need(choice.airport, "airport") ?? need(choice.city, "city");
        if (miss) return miss;
        const toCity = choice.direction !== t.toAirport;
        lines.push(`${t.direction}: ${choice.direction}`);
        if (detail.trim()) lines.push(`${bare(t.flight)}: ${detail.trim()}`);
        body = { service: "charter", from: toCity ? choice.airport : choice.city, to: toCity ? choice.city : choice.airport, roundTrip: false, pax: count };
        break;
      }
      case "air-ambulance": {
        const miss = need(from, "from", t.needPlace) ?? need(to, "to", t.needPlace);
        if (miss) return miss;
        if (placeKey(from!) === placeKey(to!)) return { problem: t.samePlace, field: "to" };
        lines.push(`${t.companions}: ${count}`);
        if (detail.trim()) lines.push(`${bare(t.condition)}: ${detail.trim()}`);
        body = { service: "charter", departure: from, stops: [to], tripType: "one-way", pax: 1 + count };
        break;
      }
      case "photo-film": {
        const miss = need(choice.type, "type") ?? need(to, "to", t.needPlace) ?? need(choice.hours, "hours");
        if (miss) return miss;
        lines.push(`${t.shootType}: ${choice.type}`, `${t.hours}: ${choice.hours}`, `${t.crew}: ${count}`);
        if (detail.trim()) lines.push(`${bare(t.brief)}: ${detail.trim()}`);
        body = { service: "photography", from: to!.locationName, to: `${title}: ${choice.type}`.slice(0, 120), pax: count };
        break;
      }
      case "scenic-tour": {
        const miss = need(choice.time, "time");
        if (miss) return miss;
        lines.push(`${t.timeOfDay}: ${choice.time}`);
        body = { service: "charter", from: locale === "mn" ? "Улаанбаатар" : "Ulaanbaatar", to: locale === "mn" ? "Тэрэлж" : "Terelj", roundTrip: true, pax: count };
        break;
      }
      case "special-events": {
        const miss = need(choice.occasion, "occasion") ?? need(to, "to", t.needPlace) ?? need(catering, "catering");
        if (miss) return miss;
        lines.push(`${t.occasion}: ${choice.occasion}`, `${t.catering}: ${catering}`);
        if (detail.trim()) lines.push(`${bare(t.wishes)}: ${detail.trim()}`);
        const start = ub();
        // An event inside Ulaanbaatar is a flight over the city: the route alone would read "Ulaanbaatar → Ulaanbaatar".
        body = start && placeKey(start) !== placeKey(to!)
          ? { service: "charter", departure: start, stops: [to], tripType: "round-trip", pax: count }
          : { service: "charter", from: to!.locationName, to: `${to!.locationName} · ${choice.occasion}`.slice(0, 120), roundTrip: false, pax: count };
        if (catering === t.yes) body.extras = ["catering"];
        break;
      }
      case "resort-transfers": {
        const miss = need(choice.resort, "resort") ?? need(from, "from", t.needPlace);
        if (miss) return miss;
        const resort: FlightLocation = { id: "resort", type: "custom", locationName: choice.resort };
        body = { service: "charter", departure: from, stops: [resort], tripType: roundTrip ? "round-trip" : "one-way", pax: count };
        break;
      }
    }
    if (!date || date < localDay()) return { problem: t.needDate, field: "date" };
    if (contact.name.trim().length < 2) return { problem: t.needName, field: "name" };
    if (!/^[0-9+()\-\s]{6,30}$/.test(contact.phone.trim())) return { problem: t.needPhone, field: "phone" };
    if (contact.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim())) return { problem: t.needEmail, field: "email" };
    return {
      body: {
        extras: [], ...body, locale, date, returnDate: roundTrip ? returnDate : "",
        name: contact.name.trim(), phone: contact.phone.trim(), email: contact.email.trim(), notes: lines.join("\n").slice(0, 1000),
      },
    };
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;
    const built = build();
    if ("problem" in built) { setMessage(built.problem); setInvalid(built.field); setState("error"); return; }
    const data = new FormData(event.currentTarget);
    setState("sending"); setMessage("");
    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...built.body, idempotencyKey: key.current ?? (key.current = requestId()), website: data.get("website"), token: data.get("cf-turnstile-response") ?? undefined }),
      });
      const result = (await response.json().catch(() => ({ ok: false }))) as { ok: boolean; id?: string; error?: string };
      if (response.ok && result.ok) {
        saveTrip({ name: contact.name.trim() || undefined, phone: contact.phone.trim() || undefined, email: contact.email.trim() || undefined });
        setReference(result.id ?? ""); setState("ok"); return;
      }
      setMessage(requestFeedback(result.error, result.id, locale));
    } catch {
      setMessage(requestFeedback(undefined, undefined, locale));
    }
    key.current = null; setAttempt((value) => value + 1); setState("error");
  }

  if (state === "ok") {
    return (
      <div className="bk-done cf-done" role="status">
        <h3>{t.okTitle}</h3>
        <p>{t.ok}</p>
        {reference && <p>{t.reference}: <strong>{reference}</strong></p>}
        {replyTime && <p className="bk-muted">{replyTime}</p>}
      </div>
    );
  }

  const setCountTo = (value: number) => { changed(); setCount(value); };
  const dates = (
    <div className="sr-field sr-dates">
      <TripDates locale={locale} label={t.when} roundTrip={roundTrip} departure={date} returnDate={returnDate} invalid={invalid === "date"}
        onChange={(nextDate, nextReturn) => { changed(); setDate(nextDate); setReturnDate(nextReturn); }} />
    </div>
  );
  const place = (label: string, value: FlightLocation | null, set: (next: FlightLocation) => void, field: string) => (
    <div className="sr-field">
      <LocationPicker locale={locale} label={label} value={value} entryId={`sr-${field}`} invalid={invalid === field} onChange={(next) => { changed(); set(next); }} />
    </div>
  );
  const textarea = (label: string) => (
    <label className="bk-notes sr-wide">{label}<textarea rows={3} maxLength={600} value={detail} onChange={(event) => { changed(); setDetail(event.target.value); }} /></label>
  );

  return (
    <form className="bk-form sr-form" onSubmit={submit} noValidate aria-label={service.title[locale]}>
      <div className="sr-grid">
        {serviceId === "airport-express" && (
          <>
            <Pills wide label={t.direction} options={[t.toCity, t.toAirport]} value={choice.direction ?? ""} onChange={pick("direction")} />
            <Pills wide label={t.airportSide} options={airportSites} value={choice.airport ?? ""} onChange={pick("airport")} invalid={invalid === "airport"} />
            <Pills wide label={t.citySide} options={citySites} value={choice.city ?? ""} onChange={pick("city")} invalid={invalid === "city"} />
            {dates}
            <Counter label={t.passengers} value={count} min={1} max={MAX_PASSENGERS} onChange={setCountTo} t={t} />
            <label className="bk-notes sr-wide">{t.flight}<input value={detail} maxLength={120} placeholder={t.flightPh} onChange={(event) => { changed(); setDetail(event.target.value); }} /></label>
          </>
        )}
        {serviceId === "air-ambulance" && (
          <>
            {place(t.pickup, from, setFrom, "from")}
            {place(t.dropoff, to, setTo, "to")}
            {dates}
            <Counter label={t.companions} value={count} min={0} max={MAX_PASSENGERS - 1} onChange={setCountTo} t={t} />
            {textarea(t.condition)}
            <p className="cf-notice sr-wide">{service.note[locale]}</p>
          </>
        )}
        {serviceId === "photo-film" && (
          <>
            <Pills wide label={t.shootType} options={t.shootTypes} value={choice.type ?? ""} onChange={pick("type")} invalid={invalid === "type"} />
            {place(t.location, to, setTo, "to")}
            {dates}
            <Pills wide label={t.hours} options={t.hourOptions} value={choice.hours ?? ""} onChange={pick("hours")} invalid={invalid === "hours"} />
            <Counter label={t.crew} value={count} min={1} max={MAX_PASSENGERS} onChange={setCountTo} t={t} />
            {textarea(t.brief)}
          </>
        )}
        {serviceId === "scenic-tour" && (
          <>
            <p className="sr-route sr-wide"><span className="sr-label">{t.route}</span>{service.facts.find((fact) => fact.label.en === "Route")?.value[locale]}</p>
            {dates}
            <Counter label={t.passengers} value={count} min={1} max={MAX_PASSENGERS} onChange={setCountTo} t={t} />
            <Pills wide label={t.timeOfDay} options={t.times} value={choice.time ?? ""} onChange={pick("time")} invalid={invalid === "time"} />
          </>
        )}
        {serviceId === "special-events" && (
          <>
            <Pills wide label={t.occasion} options={t.occasions} value={choice.occasion ?? ""} onChange={pick("occasion")} invalid={invalid === "occasion"} />
            {place(t.place, to, setTo, "to")}
            {dates}
            <Counter label={t.guests} value={count} min={1} max={MAX_PASSENGERS} onChange={setCountTo} t={t} />
            <Pills label={t.catering} options={[t.yes, t.no]} value={catering} onChange={(value) => { changed(); setCatering(value); }} invalid={invalid === "catering"} />
            {textarea(t.wishes)}
          </>
        )}
        {serviceId === "resort-transfers" && (
          <>
            <Pills wide label={t.resort} options={resorts.map((item) => item[locale])} value={choice.resort ?? ""} onChange={pick("resort")} invalid={invalid === "resort"} />
            {place(t.from, from, setFrom, "from")}
            <Pills label={t.trip} options={[t.oneWay, t.round]} value={choice.trip ?? ""} onChange={(value) => { pick("trip")(value); if (value === t.oneWay) setReturnDate(""); }} />
            {dates}
            <Counter label={t.passengers} value={count} min={1} max={MAX_PASSENGERS} onChange={setCountTo} t={t} />
          </>
        )}
      </div>

      <p className="bk-kicker cf-contact">{t.contact}</p>
      <div className="bk-fields">
        <label data-invalid={invalid === "name" || undefined}>{t.name}<input autoComplete="name" maxLength={80} value={contact.name} onChange={(event) => { changed(); setContact({ ...contact, name: event.target.value }); }} /></label>
        <label data-invalid={invalid === "phone" || undefined}>{t.phone}<input type="tel" inputMode="tel" autoComplete="tel" maxLength={30} placeholder="9911 2233" value={contact.phone} onChange={(event) => { changed(); setContact({ ...contact, phone: event.target.value }); }} /></label>
        <label data-invalid={invalid === "email" || undefined}>{t.email}<input type="email" autoComplete="email" maxLength={120} placeholder="name@example.com" value={contact.email} onChange={(event) => { changed(); setContact({ ...contact, email: event.target.value }); }} /></label>
      </div>

      {SITE_KEY && <RequestChallenge key={attempt} siteKey={SITE_KEY} />}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp" />
      <p className="bk-error" role="alert">{state === "error" ? message : ""}</p>
      <div className="bk-send">
        <p className="bk-muted">{t.notConfirmed} {replyTime}</p>
        <button type="submit" className="hb-go bk-send__button" disabled={state === "sending"}>{state === "sending" ? t.sending : t.send}</button>
      </div>
    </form>
  );
}
