"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import LocationPicker from "@/components/booking/LocationPicker";
import PartnerMark from "@/components/booking/PartnerMark";
import TripDates, { TripTime } from "@/components/booking/TripDates";
import RequestChallenge from "@/components/RequestChallenge";
import SubmitButton, { submitState } from "@/components/SubmitButton";
import TileSlideshow from "@/components/sections/TileSlideshow";
import { resortCards, shortSite, transferVehicles, type CharterService, type CharterServiceId } from "@/lib/charter-services";
import { administrativePlace, DEPARTURE_TIMES, MAX_PASSENGERS, nightNote, placeKey, SEATS_PER_HELICOPTER, type FlightLocation } from "@/lib/flight-locations";
import type { Locale } from "@/lib/i18n";
import { mediaUrl, photoSrcSet } from "@/lib/media";
import { partners, type PartnerId } from "@/lib/partners";
import { flagInvalid, SUCCESS_HOLD_MS } from "@/lib/motion";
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
    needChoice: "Тэмдэглэсэн сонголтоо хийнэ үү.", needPlace: "Байршлаа сонгоно уу.", needAll: "Тэмдэглэсэн талбаруудыг бөглөнө үү.",
    departTime: "Хөөрөх цаг", flexibleTime: "Цаг уян хатан",
    both: "8-аас олон хүн: та манай хоёр нисдэг тэргээр хоёуланг нь ашиглан нисэнэ (тус бүр 8 суудалтай).",
    passengers: "Зорчигч", fewer: "Нэгээр цөөлөх", more: "Нэгээр нэмэх", when: "Хэзээ",
    direction: "Чиглэл", toCity: "Нисэх буудлаас хот руу", toAirport: "Хотоос нисэх буудал руу",
    flight: "Онгоцны нислэгийн дугаар, цаг (заавал биш)",
    to: "Хаашаа", swap: "Чиглэлийг солих", choose: "Сонгох", flightBox: "Нислэгийн дугаар", flightBoxPh: "OM302 · заавал биш",
    pickup: "Хаанаас авах", companions: "Дагалдах хүн", condition: "Өвчтөний байдал, шаардлагатай тоног төхөөрөмж (заавал биш)",
    shootType: "Зураг авалтын төрөл", shootTypes: ["Кино", "Гэрэл зураг", "Арилжааны", "Бусад"], location: "Зураг авах байршил", hours: "Агаарт байх хугацаа",
    hourOptions: ["1 цаг", "2 цаг", "3 цаг", "Өдөржин"], crew: "Багийн гишүүд", brief: "Санаа, хүссэн зураг авалт (заавал биш)",
    route: "Чиглэл", timeOfDay: "Цаг", times: ["Өглөө", "Өдөр", "Нар жаргах үе"],
    occasion: "Ямар үйл явдал вэ", occasionPh: "Жишээ: хурим, гэрлэх санал, төрсөн өдөр", needOccasion: "Ямар үйл явдал болохыг бичнэ үү.", place: "Хаана", guests: "Зочид",
    catering: "Тансаг хоолны үйлчилгээ", yes: "Тийм", no: "Үгүй", wishes: "Хүсэлт, санаа (заавал биш)",
    resort: "Амралтын газар", from: "Хаанаас", trip: "Нислэг", oneWay: "Нэг талдаа", round: "Ирж очих",
    car: "Автомашинаар тосох, хүргэх", food: "Хоол", foodOptions: ["Өглөөний цай", "Үндсэн хоол", "Хэрэггүй"],
    provider: "Хүсэлт илгээх байгууллага", needProvider: "Байгууллагаа сонгоно уу.",
    providerInfo: {
      sos: "SOS Medical-ийн эмнэлгийн багтай хамтран өвчтөнийг эмнэлгийн тусламжид шуурхай тээвэрлэнэ.",
      intermed: "Интермед эмнэлгийн дээврийн буух талбай руу шууд газардах өвчтөн тээвэрлэлт.",
    } as Partial<Record<PartnerId, string>>,
    noticeTimes: "Яаралтай ажиллагаа, түргэн тусламжийн нислэгийг 30 минутын өмнө мэдэгдэнэ үү.",
    duration: "Нислэгийн хугацаа", durations: ["30 минут", "1 цаг"], terelj: "Тэрэлж", tereljOptions: ["Тэрэлжийг оруулах", "Тэрэлжгүй"], removeTerelj: "Тэрэлжийг хасах",
    huntArea: "Очих бүс (буух цэг)", huntTrip: "Нислэг", dropOnly: "Зөвхөн хүргэх", dropAndCollect: "Хүргэж, тосож авах",
    organiser: "Аялал зохион байгуулагч, зөвшөөрлийн мэдээлэл (заавал биш)",
    pickupPlace: "Тосох газар", pickupPh: "Жишээ: зочид буудал, нисэх буудал, гэрийн хаяг", dropPlace: "Хүргэх газар", guestsCount: "Зочдын тоо",
    transferNote: "Нислэгийн цаг, хаяг, ачаа тээш (заавал биш)", needPickup: "Тосох газраа бичнэ үү.", vehicle: "Автомашин", needVehicle: "Автомашинаа сонгоно уу.",
  },
  en: {
    request: "Request", close: "Close", contact: "Contact details", name: "Full name", phone: "Phone", email: "Email (optional)",
    send: "Send request", sending: "Sending…", notConfirmed: "This is a request, not a confirmed booking.",
    ok: "Your request has been received. Our team will review availability and pricing before contacting you.", okTitle: "Request received", reference: "Request number",
    needName: "Please enter your name.", needPhone: "Please enter a valid phone number (for example 9911 2233).", needEmail: "Please enter a valid email address.", needDate: "Please choose the date.",
    needChoice: "Please make the highlighted choice.", needPlace: "Please choose the place.", needAll: "Please fill in the highlighted fields.",
    departTime: "Departure time", flexibleTime: "Flexible time",
    both: "More than 8 people: your group flies in both of our helicopters (8 seats each).",
    passengers: "Passengers", fewer: "One fewer", more: "One more", when: "When",
    direction: "Direction", toCity: "Airport to city", toAirport: "City to airport",
    flight: "Your airline flight number and time (optional)",
    to: "To", swap: "Swap direction", choose: "Choose", flightBox: "Flight no.", flightBoxPh: "OM302 · optional",
    pickup: "Pick-up place", companions: "People accompanying", condition: "Patient's condition and equipment needed (optional)",
    shootType: "Type of shoot", shootTypes: ["Film", "Photography", "Commercial", "Other"], location: "Shoot location", hours: "Time in the air",
    hourOptions: ["1 hour", "2 hours", "3 hours", "Full day"], crew: "Crew members", brief: "Ideas and shots you want (optional)",
    route: "Route", timeOfDay: "Time of day", times: ["Morning", "Midday", "Sunset"],
    occasion: "The occasion", occasionPh: "For example: wedding, proposal, birthday", needOccasion: "Please tell us the occasion.", place: "Where", guests: "Guests",
    catering: "Luxury catering", yes: "Yes", no: "No", wishes: "Wishes and ideas (optional)",
    resort: "Resort", from: "From", trip: "Flight", oneWay: "One-way", round: "Round-trip",
    car: "Pick-up and drop-off by car", food: "Food", foodOptions: ["Breakfast", "Main meal", "None"],
    provider: "Send the request to", needProvider: "Please choose the medical partner.",
    providerInfo: {
      sos: "Patient transport to medical care, arranged together with SOS Medical's medical team.",
      intermed: "Patient transport straight to the Intermed Hospital rooftop helipad.",
    } as Partial<Record<PartnerId, string>>,
    noticeTimes: "Please give 30 minutes' notice for emergency and ambulance flights.",
    duration: "Flight time", durations: ["30 minutes", "1 hour"], terelj: "Terelj", tereljOptions: ["Include Terelj", "Without Terelj"], removeTerelj: "Remove Terelj",
    huntArea: "Hunting area (landing point)", huntTrip: "Flight", dropOnly: "Drop-off only", dropAndCollect: "Drop-off and pick-up",
    organiser: "Trip organiser and permit details (optional)",
    pickupPlace: "Pick-up place", pickupPh: "For example: hotel, airport, home address", dropPlace: "Drop-off", guestsCount: "Guests",
    transferNote: "Flight time, address, luggage (optional)", needPickup: "Please enter the pick-up place.", vehicle: "Car", needVehicle: "Please choose a car.",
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

/** The resort choice as photo cards: each resort's photos cross-fade on its card (one radio per resort). */
function ResortCards({ label, locale, value, onChange, invalid }: {
  label: string; locale: Locale; value: string; onChange: (value: string) => void; invalid?: boolean;
}) {
  return (
    <div className="sr-field sr-wide" data-invalid={invalid || undefined}>
      <span className="sr-label">{label}</span>
      <div className="resort-cards" role="radiogroup" aria-label={label}>
        {resortCards.map((resort, index) => {
          const name = resort.name[locale];
          return (
            <button key={resort.id} type="button" className="resort-card" role="radio" aria-checked={value === name} onClick={() => onChange(name)}>
              <span className="resort-card__media" aria-hidden="true">
                {resort.photos.length > 0 && <TileSlideshow className="resort-card__photo" images={resort.photos} alt="" intervalMs={3600} delayMs={index * 700} />}
              </span>
              <span className="resort-card__name">{name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The car choice for a guest pick-up: each A-JET car cut out on white, with its name and type (one radio per car). */
function VehicleCards({ label, locale, value, onChange, invalid }: {
  label: string; locale: Locale; value: string; onChange: (value: string) => void; invalid?: boolean;
}) {
  return (
    <div className="sr-field sr-wide" data-invalid={invalid || undefined}>
      <span className="sr-label">{label}</span>
      <div className="vehicle-cards" role="radiogroup" aria-label={label}>
        {transferVehicles.map((vehicle) => {
          const name = vehicle.name[locale];
          return (
            <button key={vehicle.id} type="button" className="vehicle-card" role="radio" aria-checked={value === name} onClick={() => onChange(name)}>
              <img className="vehicle-card__photo" src={vehicle.image} alt="" width="800" height="450" loading="lazy" />
              <span className="vehicle-card__text"><span className="vehicle-card__name">{name}</span><small>{vehicle.kind[locale]}</small></span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** One end of the airport flight: a field showing the chosen site's short name, which opens that side's sites (same look as the
 *  place picker). Keyboard: arrow keys to move, Enter to choose, Escape to close. */
function SitePicker({ label, options, value, onChange, invalid, placeholder }: {
  label: string; options: readonly string[]; value: string; onChange: (value: string) => void; invalid?: boolean; placeholder: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const listId = useId();
  useEffect(() => {
    if (!open) return;
    list.current?.focus();
    const outside = (event: MouseEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, [open]);
  const show = () => { setActive(Math.max(0, options.indexOf(value))); setOpen(true); };
  const choose = (option: string) => { onChange(option); setOpen(false); trigger.current?.focus(); };
  function onKey(event: KeyboardEvent<HTMLUListElement>) {
    if (event.key === "ArrowDown") { event.preventDefault(); setActive((index) => Math.min(index + 1, options.length - 1)); }
    else if (event.key === "ArrowUp") { event.preventDefault(); setActive((index) => Math.max(index - 1, 0)); }
    else if (event.key === "Enter" || event.key === " ") { event.preventDefault(); if (options[active]) choose(options[active]); }
    else if (event.key === "Escape") { event.preventDefault(); setOpen(false); trigger.current?.focus(); }
    else if (event.key === "Tab") setOpen(false);
  }
  return (
    <div className={`lp${open ? " is-open" : ""}`} ref={root}>
      <button ref={trigger} type="button" className="lp-trigger" aria-haspopup="listbox" aria-expanded={open} data-invalid={invalid || undefined}
        onClick={() => (open ? setOpen(false) : show())}>
        <span className="lp-trigger__label">{label}</span>
        <span className={`lp-trigger__value${value ? "" : " is-empty"}`}>{value ? shortSite(value) : placeholder}</span>
      </button>
      {open && (
        <div className="lp-pop sr-sites">
          <ul ref={list} className="lp-list" role="listbox" id={listId} aria-label={label} tabIndex={-1} aria-activedescendant={`${listId}-${active}`} onKeyDown={onKey}>
            {options.map((option, index) => (
              <li key={option} id={`${listId}-${index}`} role="option" aria-selected={option === value}
                className={`lp-opt${index === active ? " is-active" : ""}${option === value ? " is-current" : ""}`}
                onMouseEnter={() => setActive(index)} onClick={() => choose(option)}>
                <span className="lp-opt__main">{shortSite(option)}{shortSite(option) !== option && <small>{option}</small>}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Counter({ label, value, min, max, onChange, t, boxed }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void; t: T; boxed?: boolean }) {
  const controls = (
    <>
      <button type="button" aria-label={t.fewer} disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
      <output aria-live="polite">{value}</output>
      <button type="button" aria-label={t.more} disabled={value >= max} onClick={() => onChange(value + 1)}>+</button>
    </>
  );
  return (
    <div className="sr-field">
      {boxed ? (
        // Boxed: the label sits inside the field, like the date and place fields beside it.
        <div className="lp-trigger sr-box" role="group" aria-label={label}>
          <span className="lp-trigger__label" aria-hidden="true">{label}</span>
          <div className="hb-count__controls sr-count">{controls}</div>
        </div>
      ) : (
        <>
          <span className="sr-label">{label}</span>
          <div className="hb-count__controls sr-count" role="group" aria-label={label}>{controls}</div>
        </>
      )}
    </div>
  );
}

/** "Partner" with the partner's logo on a white plate (logos are drawn for a light background), for a service run with a partner.
 *  Several ids (the air ambulance's two hospitals) show one plate each under "Partners". */
export function PartnerBadge({ locale, id }: { locale: Locale; id: PartnerId | PartnerId[] }) {
  const ids = Array.isArray(id) ? id : [id];
  const label = ids.length > 1 ? (locale === "mn" ? "Хамтрагчид" : "Partners") : (locale === "mn" ? "Хамтрагч" : "Partner");
  return (
    <p className="partner-badge">
      <span className="partner-badge__label">{label}</span>
      {ids.map((item) => <span className="partner-badge__plate" key={item}><PartnerMark id={item} size="md" /></span>)}
    </p>
  );
}

/** A field label without its "(optional)" ending, for the note the team reads. */
const bare = (label: string) => label.replace(/\s*\([^)]*\)$/, "");

const localDay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

/** The pop-up that holds the form of whichever service was chosen. */
/** `services`: the shown services with the editors' wording (lib/charter-services-store.ts), passed down from the page. */
export function ServiceRequestDialog({ locale, replyTime, services }: { locale: Locale; replyTime: string; services: CharterService[] }) {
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

  const service = services.find((item) => item.id === serviceId);
  const facts = service ? service.facts.filter((fact) => fact.label.en !== "Route").map((fact) => fact.value[locale]).join(" · ") : "";
  return (
    <dialog ref={dialog} className="booking-dialog service-dialog" aria-labelledby="service-request-title"
      onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      {service && (
        <div className="booking-dialog__inner">
          {/* The service's photograph across the top (design of December 2026). */}
          <img className="service-dialog__photo" src={mediaUrl(service.image)} srcSet={photoSrcSet(service.image)} sizes="780px" alt="" width="780" height="220"
            style={service.imagePosition ? { objectPosition: service.imagePosition } : undefined} />
          <div className="booking-dialog__head">
            <div>
              <p className="eyebrow">{text[locale].request}</p>
              <h2 id="service-request-title">{service.title[locale]}</h2>
              <p className="booking-dialog__intro">{service.tagline[locale]}{facts && <span className="sr-facts">{facts}</span>}</p>
              {service.partner && <PartnerBadge locale={locale} id={service.partner} />}
            </div>
            <button type="button" className="booking-dialog__close" aria-label={text[locale].close} onClick={() => dialog.current?.close()}>×</button>
          </div>
          <ServiceRequestForm key={`${service.id}-${round}`} locale={locale} service={service} replyTime={replyTime} />
        </div>
      )}
    </dialog>
  );
}

function ServiceRequestForm({ locale, service, replyTime }: { locale: Locale; service: CharterService; replyTime: string }) {
  const t = text[locale];
  const serviceId = service.id;
  const ub = () => administrativePlace("from", "ulaanbaatar", undefined, locale);
  const [choice, setChoice] = useState<Record<string, string>>((): Record<string, string> => {
    if (serviceId === "airport-express") return { direction: t.toCity };
    if (serviceId === "resort-transfers") return { trip: t.round };
    if (serviceId === "scenic-tour") return { duration: t.durations[0], terelj: t.tereljOptions[0] };
    if (serviceId === "hunting") return { trip: t.dropAndCollect };
    return {};
  });
  // Resort and hunting flights usually leave from Ulaanbaatar, so it is filled in (and can be changed).
  const [from, setFrom] = useState<FlightLocation | null>(() => (serviceId === "resort-transfers" || serviceId === "hunting" ? ub() : null));
  const [to, setTo] = useState<FlightLocation | null>(null);
  // Medical flights are usually needed the same day (30 minutes' notice), so the date starts at today and can be changed.
  const [date, setDate] = useState(() => (serviceId === "air-ambulance" ? localDay() : ""));
  const [returnDate, setReturnDate] = useState("");
  const [count, setCount] = useState(serviceId === "air-ambulance" ? 0 : 1);
  const [catering, setCatering] = useState("");
  const [detail, setDetail] = useState("");
  const [contact, setContact] = useState(() => {
    const memory = typeof window === "undefined" ? {} : readTrip();
    return { name: memory.name ?? "", phone: memory.phone ?? "", email: memory.email ?? "" };
  });
  const [state, setState] = useState<"idle" | "sending" | "sent" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");
  const [time, setTime] = useState("");
  const [invalid, setInvalid] = useState<string[]>([]);
  const bad = (field: string) => invalid.includes(field);
  const [reference, setReference] = useState("");
  const [attempt, setAttempt] = useState(0);
  const key = useRef<string | null>(null);
  // Answering a marked field unmarks only that one; the others stay marked until they are answered too.
  const changed = (field?: string) => { key.current = null; setMessage(""); setInvalid((list) => list.filter((item) => item !== field)); if (state === "error") setState("idle"); };
  const pick = (field: string) => (value: string) => { changed(field); setChoice((current) => ({ ...current, [field]: value })); };
  const roundTrip = (serviceId === "resort-transfers" && choice.trip === t.round) || (serviceId === "hunting" && choice.trip === t.dropAndCollect);
  const airportSites = service.groups?.[0]?.items.map((item) => item[locale]) ?? [];
  const citySites = service.groups?.[1]?.items.map((item) => item[locale]) ?? [];
  const toCity = choice.direction !== t.toAirport;
  // Scenic tour: the route's stops. Terelj is a stop the client can take off the route (×) or put back (+).
  const scenicCity = locale === "mn" ? "Улаанбаатар" : "Ulaanbaatar";
  const scenicSights = locale === "mn" ? "Цонжин болдог" : "Tsonjin Boldog";
  const withTerelj = choice.terelj !== t.tereljOptions[1];
  // The pressed button disappears, so focus moves to the one that replaces it (× ↔ + Terelj).
  const stopFocus = useRef(false);
  const toggleTerelj = (include: boolean) => { stopFocus.current = true; pick("terelj")(t.tereljOptions[include ? 0 : 1]); };
  const focusIfToggled = (element: HTMLButtonElement | null) => { if (element && stopFocus.current) { stopFocus.current = false; element.focus(); } };

  /** Checks this service's answers and builds what /api/quote expects, or names every missing answer (so all are marked at once). */
  function build(): { body: Record<string, unknown> } | { problem: string; fields: string[] } {
    const title = service.title[locale];
    const lines: string[] = [title];
    const missing: { field: string; problem: string }[] = [];
    const need = (ok: unknown, field: string, problem: string = t.needChoice) => { if (!ok) missing.push({ field, problem }); };
    let body: Record<string, unknown> = {};
    // A service with a missing answer skips building its part; the date and contact checks below still run, so every gap is marked.
    switch (serviceId) {
      case "airport-express": {
        need(toCity ? choice.airport : choice.city, toCity ? "airport" : "city");
        need(toCity ? choice.city : choice.airport, toCity ? "city" : "airport");
        if (missing.length) break;
        lines.push(`${t.direction}: ${choice.direction}`);
        if (detail.trim()) lines.push(`${bare(t.flight)}: ${detail.trim()}`);
        body = { service: "charter", from: toCity ? choice.airport : choice.city, to: toCity ? choice.city : choice.airport, roundTrip: false, pax: count, time };
        break;
      }
      case "air-ambulance": {
        // The chosen hospital is the destination, so the form asks only where to collect the patient.
        need(choice.provider, "provider", t.needProvider); need(from, "from", t.needPlace);
        if (missing.length) break;
        lines.push(`${t.provider}: ${choice.provider}`, `${t.companions}: ${count}`);
        if (detail.trim()) lines.push(`${bare(t.condition)}: ${detail.trim()}`);
        const hospital: FlightLocation = { id: "hospital", type: "custom", locationName: choice.provider };
        body = { service: "charter", departure: from, stops: [hospital], tripType: "one-way", pax: 1 + count };
        break;
      }
      case "photo-film": {
        need(choice.type, "type"); need(to, "to", t.needPlace); need(choice.hours, "hours");
        if (missing.length) break;
        lines.push(`${t.shootType}: ${choice.type}`, `${t.hours}: ${choice.hours}`, `${t.crew}: ${count}`);
        if (detail.trim()) lines.push(`${bare(t.brief)}: ${detail.trim()}`);
        body = { service: "photography", from: to!.locationName, to: `${title}: ${choice.type}`.slice(0, 120), pax: count };
        break;
      }
      case "scenic-tour": {
        need(choice.time, "time");
        if (missing.length) break;
        lines.push(`${t.timeOfDay}: ${choice.time}`, `${t.duration}: ${choice.duration}`, `${t.terelj}: ${choice.terelj}`);
        body = { service: "charter", from: scenicCity, to: withTerelj ? `${scenicSights} → ${t.terelj}` : scenicSights, roundTrip: true, pax: count };
        break;
      }
      case "special-events": {
        const occasion = (choice.occasion ?? "").trim();
        need(occasion.length >= 2, "occasion", t.needOccasion); need(to, "to", t.needPlace); need(catering, "catering");
        if (missing.length) break;
        lines.push(`${t.occasion}: ${occasion}`, `${t.catering}: ${catering}`);
        if (detail.trim()) lines.push(`${bare(t.wishes)}: ${detail.trim()}`);
        const start = ub();
        // An event inside Ulaanbaatar is a flight over the city: the route alone would read "Ulaanbaatar → Ulaanbaatar".
        body = start && placeKey(start) !== placeKey(to!)
          ? { service: "charter", departure: start, stops: [to], tripType: "round-trip", pax: count }
          : { service: "charter", from: to!.locationName, to: `${to!.locationName} · ${occasion}`.slice(0, 120), roundTrip: false, pax: count };
        if (catering === t.yes) body.extras = ["catering"];
        break;
      }
      case "resort-transfers": {
        need(choice.resort, "resort"); need(from, "from", t.needPlace);
        if (missing.length) break;
        const resort: FlightLocation = { id: "resort", type: "custom", locationName: choice.resort };
        // The car and the food (by The Apollo Restaurant & Lounge) are optional; what was chosen goes to the team with the request.
        if (choice.car) lines.push(`${t.car}: ${choice.car}`);
        if (choice.food) lines.push(`${t.food}: ${choice.food}`);
        const extras = [...(choice.car === t.yes ? ["transfers"] : []), ...(choice.food && choice.food !== t.foodOptions[2] ? ["catering"] : [])];
        body = { service: "charter", departure: from, stops: [resort], tripType: roundTrip ? "round-trip" : "one-way", pax: count, extras };
        break;
      }
      case "guest-transfers": {
        // A ground transfer, not a flight: sent as the vehicle request type with the transfers extra (lib/journey.ts).
        const pickup = (choice.pickup ?? "").trim();
        need(choice.vehicle, "vehicle", t.needVehicle); need(pickup.length >= 2, "pickup", t.needPickup); need(choice.drop, "drop");
        if (missing.length) break;
        lines.push(`${t.vehicle}: ${choice.vehicle}`, `${t.pickupPlace}: ${pickup}`, `${t.dropPlace}: ${choice.drop}`, `${t.guestsCount}: ${count}`);
        if (detail.trim()) lines.push(`${bare(t.transferNote)}: ${detail.trim()}`);
        body = { service: "vehicle", extras: ["transfers"], from: pickup.slice(0, 120), to: choice.drop, roundTrip: false, pax: count };
        break;
      }
      case "hunting": {
        // Drop-off on the departure date; with pick-up, the return date is when the party is collected.
        need(from, "from", t.needPlace); need(to, "to", t.needPlace);
        if (missing.length) break;
        lines.push(`${t.huntTrip}: ${choice.trip}`, `${t.passengers}: ${count}`);
        if (detail.trim()) lines.push(`${bare(t.organiser)}: ${detail.trim()}`);
        body = { service: "charter", departure: from, stops: [to], tripType: roundTrip ? "round-trip" : "one-way", pax: count };
        break;
      }
    }
    need(date && date >= localDay(), "date", t.needDate);
    need(contact.name.trim().length >= 2, "name", t.needName);
    need(/^[0-9+()\-\s]{6,30}$/.test(contact.phone.trim()), "phone", t.needPhone);
    need(!contact.email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim()), "email", t.needEmail);
    if (missing.length) return { problem: missing.length > 1 ? t.needAll : missing[0].problem, fields: missing.map((item) => item.field) };
    return {
      body: {
        extras: [], ...body, locale, date, returnDate: roundTrip ? returnDate : "",
        name: contact.name.trim(), phone: contact.phone.trim(), email: contact.email.trim(), notes: lines.join("\n").slice(0, 1000),
      },
    };
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending" || state === "sent") return;
    const built = build();
    // Every missing answer is marked, shaken once, and focus moves to the first (lib/motion.ts).
    if ("problem" in built) { setMessage(built.problem); setInvalid(built.fields); setState("error"); flagInvalid(event.currentTarget); return; }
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
        // The button shows its check and "Sent" first, then the confirmation replaces the form.
        setReference(result.id ?? ""); setState("sent"); window.setTimeout(() => setState("ok"), SUCCESS_HOLD_MS); return;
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
      <TripDates locale={locale} label={t.when} roundTrip={roundTrip} departure={date} returnDate={returnDate} invalid={bad("date")}
        passengers={serviceId === "air-ambulance" ? 1 + count : count}
        onChange={(nextDate, nextReturn) => { changed("date"); setDate(nextDate); setReturnDate(nextReturn); }} />
    </div>
  );
  const place = (label: string, value: FlightLocation | null, set: (next: FlightLocation) => void, field: string, end = false) => (
    <div className={`sr-field${end ? " sr-field--end" : ""}`}>
      <LocationPicker locale={locale} label={label} value={value} entryId={`sr-${field}`} invalid={bad(field)} onChange={(next) => { changed(field); set(next); }} />
    </div>
  );
  // Airport flight: the airport-side and city-side site fields, placed as "from" or "to" by the direction.
  const airportEnd = (label: string) => (
    <SitePicker key="airport" label={label} options={airportSites} value={choice.airport ?? ""} onChange={pick("airport")} invalid={bad("airport")} placeholder={t.choose} />
  );
  const cityEnd = (label: string) => (
    <SitePicker key="city" label={label} options={citySites} value={choice.city ?? ""} onChange={pick("city")} invalid={bad("city")} placeholder={t.choose} />
  );
  const textarea = (label: string) => (
    <label className="bk-notes sr-wide">{label}<textarea rows={3} maxLength={600} value={detail} onChange={(event) => { changed(); setDetail(event.target.value); }} /></label>
  );

  return (
    <form className="bk-form sr-form" onSubmit={submit} noValidate aria-label={service.title[locale]}>
      <div className={`sr-grid${serviceId === "airport-express" ? " sr-grid--quick" : ""}`}>
        {serviceId === "airport-express" && (
          <>
            {/* One route line: where from ⇄ where to. The swap button sets the direction (airport → city or city → airport). */}
            <div className="sr-trip sr-wide">
              <div className="sr-field">{toCity ? airportEnd(t.from) : cityEnd(t.from)}</div>
              <button type="button" className="sr-swap" aria-label={t.swap} title={t.swap} onClick={() => pick("direction")(toCity ? t.toAirport : t.toCity)}>
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 8h15l-4-4M20 16H5l4 4" />
                </svg>
              </button>
              <div className="sr-field sr-field--end">{toCity ? cityEnd(t.to) : airportEnd(t.to)}</div>
            </div>
            {dates}
            <div className="sr-field sr-dates">
              <TripTime locale={locale} label={t.departTime} flexible={t.flexibleTime} times={DEPARTURE_TIMES} value={time} note={nightNote[locale]}
                onChange={(next) => { changed(); setTime(next); }} />
            </div>
            <Counter boxed label={t.passengers} value={count} min={1} max={MAX_PASSENGERS} onChange={setCountTo} t={t} />
            <div className="sr-field">
              <label className="lp-trigger sr-box sr-box--input">
                <span className="lp-trigger__label">{t.flightBox}</span>
                <input value={detail} maxLength={120} placeholder={t.flightBoxPh} onChange={(event) => { changed(); setDetail(event.target.value); }} />
              </label>
            </div>
          </>
        )}
        {serviceId === "air-ambulance" && (
          <>
            <div className="sr-field sr-wide" data-invalid={bad("provider") || undefined}>
              <span className="sr-label">{t.provider}</span>
              <div className="sr-providers" role="radiogroup" aria-label={t.provider}>
                {(service.providers ?? []).map((id) => (
                  // The template's option row (hb-opt): the partner's logo once supplied (initials until then), its name and what it does.
                  <button key={id} type="button" className="hb-opt" role="radio" aria-checked={choice.provider === partners[id].name} onClick={() => pick("provider")(partners[id].name)}>
                    {partners[id].logo
                      ? <span className="hb-opt__icon hb-opt__icon--logo"><PartnerMark id={id} /></span>
                      : <span className="hb-opt__icon">{partners[id].name.split(" ").map((word) => word[0]).join("")}</span>}
                    <span className="hb-opt__text"><span>{partners[id].name}</span><small>{t.providerInfo[id]}</small></span>
                  </button>
                ))}
              </div>
            </div>
            {place(t.pickup, from, setFrom, "from")}
            {dates}
            <Counter label={t.companions} value={count} min={0} max={MAX_PASSENGERS - 1} onChange={setCountTo} t={t} />
            {textarea(t.condition)}
            <p className="cf-notice sr-wide">{t.noticeTimes} {service.note[locale]}</p>
          </>
        )}
        {serviceId === "photo-film" && (
          <>
            <Pills wide label={t.shootType} options={t.shootTypes} value={choice.type ?? ""} onChange={pick("type")} invalid={bad("type")} />
            {place(t.location, to, setTo, "to")}
            {dates}
            <Pills wide label={t.hours} options={t.hourOptions} value={choice.hours ?? ""} onChange={pick("hours")} invalid={bad("hours")} />
            <Counter label={t.crew} value={count} min={1} max={MAX_PASSENGERS} onChange={setCountTo} t={t} />
            {textarea(t.brief)}
          </>
        )}
        {serviceId === "scenic-tour" && (
          <>
            <div className="sr-route sr-wide">
              <span className="sr-label">{t.route}</span>
              <span className="sr-stops">
                {scenicCity} → {scenicSights}
                {withTerelj ? (
                  <> → <span className="sr-stop">{t.terelj}
                    <button type="button" ref={focusIfToggled} aria-label={t.removeTerelj} title={t.removeTerelj} onClick={() => toggleTerelj(false)}>
                      <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                    </button>
                  </span></>
                ) : (
                  <button type="button" ref={focusIfToggled} className="sr-stop-add" onClick={() => toggleTerelj(true)}>+ {t.terelj}</button>
                )}
              </span>
            </div>
            {dates}
            <Counter label={t.passengers} value={count} min={1} max={MAX_PASSENGERS} onChange={setCountTo} t={t} />
            <Pills wide label={t.timeOfDay} options={t.times} value={choice.time ?? ""} onChange={pick("time")} invalid={bad("time")} />
            <Pills wide label={t.duration} options={t.durations} value={choice.duration ?? ""} onChange={pick("duration")} />
            <p className="cf-notice sr-wide">{service.note[locale]}</p>
          </>
        )}
        {serviceId === "special-events" && (
          <>
            <label className="bk-notes sr-wide" data-invalid={bad("occasion") || undefined}>{t.occasion}
              <input value={choice.occasion ?? ""} maxLength={80} placeholder={t.occasionPh} onChange={(event) => pick("occasion")(event.target.value)} />
            </label>
            {place(t.place, to, setTo, "to")}
            {dates}
            <Counter label={t.guests} value={count} min={1} max={MAX_PASSENGERS} onChange={setCountTo} t={t} />
            <Pills label={t.catering} options={[t.yes, t.no]} value={catering} onChange={(value) => { changed("catering"); setCatering(value); }} invalid={bad("catering")} />
            {textarea(t.wishes)}
          </>
        )}
        {serviceId === "resort-transfers" && (
          <>
            <ResortCards label={t.resort} locale={locale} value={choice.resort ?? ""} onChange={pick("resort")} invalid={bad("resort")} />
            {place(t.from, from, setFrom, "from")}
            <Pills label={t.trip} options={[t.oneWay, t.round]} value={choice.trip ?? ""} onChange={(value) => { pick("trip")(value); if (value === t.oneWay) setReturnDate(""); }} />
            {dates}
            <Counter label={t.passengers} value={count} min={1} max={MAX_PASSENGERS} onChange={setCountTo} t={t} />
            <Pills label={t.car} options={[t.yes, t.no]} value={choice.car ?? ""} onChange={pick("car")} />
            <Pills label={t.food} options={t.foodOptions} value={choice.food ?? ""} onChange={pick("food")} />
          </>
        )}
        {serviceId === "guest-transfers" && (
          <>
            <VehicleCards label={t.vehicle} locale={locale} value={choice.vehicle ?? ""} onChange={pick("vehicle")} invalid={bad("vehicle")} />
            <label className="bk-notes sr-wide" data-invalid={bad("pickup") || undefined}>{t.pickupPlace}
              <input value={choice.pickup ?? ""} maxLength={120} placeholder={t.pickupPh} onChange={(event) => pick("pickup")(event.target.value)} />
            </label>
            <Pills wide label={t.dropPlace} options={service.groups?.[0]?.items.map((item) => item[locale]) ?? []} value={choice.drop ?? ""} onChange={pick("drop")} invalid={bad("drop")} />
            {dates}
            <Counter label={t.guestsCount} value={count} min={1} max={MAX_PASSENGERS} onChange={setCountTo} t={t} />
            {textarea(t.transferNote)}
            <p className="cf-notice sr-wide">{service.note[locale]}</p>
          </>
        )}
        {serviceId === "hunting" && (
          <>
            {place(t.from, from, setFrom, "from")}
            {place(t.huntArea, to, setTo, "to", true)}
            <Pills wide label={t.huntTrip} options={[t.dropAndCollect, t.dropOnly]} value={choice.trip ?? ""}
              onChange={(value) => { pick("trip")(value); if (value === t.dropOnly) setReturnDate(""); }} />
            {dates}
            <Counter label={t.passengers} value={count} min={1} max={MAX_PASSENGERS} onChange={setCountTo} t={t} />
            {textarea(t.organiser)}
            <p className="cf-notice sr-wide">{service.note[locale]}</p>
          </>
        )}
        {/* 9 or more people take both helicopters (same note as the flight booking form). Guest transfers are by car. */}
        {serviceId !== "guest-transfers" && (serviceId === "air-ambulance" ? 1 + count : count) > SEATS_PER_HELICOPTER && <p className="hb-note sr-wide">{t.both}</p>}
      </div>

      <p className="bk-kicker cf-contact">{t.contact}</p>
      <div className="bk-fields">
        <label data-invalid={bad("name") || undefined}>{t.name}<input autoComplete="name" maxLength={80} value={contact.name} onChange={(event) => { changed("name"); setContact({ ...contact, name: event.target.value }); }} /></label>
        <label data-invalid={bad("phone") || undefined}>{t.phone}<input type="tel" inputMode="tel" autoComplete="tel" maxLength={30} placeholder="9911 2233" value={contact.phone} onChange={(event) => { changed("phone"); setContact({ ...contact, phone: event.target.value }); }} /></label>
        <label data-invalid={bad("email") || undefined}>{t.email}<input type="email" autoComplete="email" maxLength={120} placeholder="name@example.com" value={contact.email} onChange={(event) => { changed("email"); setContact({ ...contact, email: event.target.value }); }} /></label>
      </div>

      {SITE_KEY && <RequestChallenge key={attempt} siteKey={SITE_KEY} />}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp" />
      <p className="bk-error" aria-live="polite">{state === "error" ? message : ""}</p>
      <div className="bk-send">
        <p className="bk-muted">{t.notConfirmed} {replyTime}</p>
        <SubmitButton className="hb-go bk-send__button" state={submitState(state)} locale={locale}>{t.send}</SubmitButton>
      </div>
    </form>
  );
}
