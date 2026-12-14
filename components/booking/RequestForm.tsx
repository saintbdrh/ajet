"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import LocationPicker from "@/components/booking/LocationPicker";
import OptionPicker from "@/components/booking/OptionPicker";
import PartnerMark from "@/components/booking/PartnerMark";
import TripDates, { TripTime } from "@/components/booking/TripDates";
import RequestChallenge from "@/components/RequestChallenge";
import SubmitButton, { submitState } from "@/components/SubmitButton";
import TileSlideshow from "@/components/sections/TileSlideshow";
import { resortCards, shortSite, transferVehicles, type CharterService, type CharterServiceId } from "@/lib/charter-services";
import {
  administrativePlace, DEPARTURE_TIMES, internationalCountries, internationalPlace, MAX_PASSENGERS, MAX_STOPS, nightNote, placeKey,
  SEATS_PER_HELICOPTER, type CountryId, type FlightLocation, type FlightScope,
} from "@/lib/flight-locations";
import { growClose, growOpen } from "@/lib/grow-open";
import type { Locale } from "@/lib/i18n";
import { flagInvalid, SUCCESS_HOLD_MS } from "@/lib/motion";
import { partners, type PartnerId } from "@/lib/partners";
import { requestFeedback } from "@/lib/request-feedback";
import { requestId } from "@/lib/request-id";
import { readTrip, saveTrip } from "@/lib/trip-memory";
import { charterFormText } from "@/lib/text/charter-form";
import { pageText } from "@/lib/text/page-text";
import { serviceRequestText } from "@/lib/text/service-request";

// The one flight request (approved 14 December 2026). The same form opens from the hero bar, "Book Now", every #booking link, each
// service's Book button and the /quote page. On top the service; under it only the destination changes with the service (an airport
// and a helipad, a hospital, a resort, a hunting area, a car...). Date, time, people, the four extra service cards, contact details and
// notes stay the same for every service. It sends a request to /api/quote, not a booking: the team confirms route, aircraft and price.

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
export const BOOKING_PREFILL_EVENT = "ajet:booking-prefill";
export const SERVICE_REQUEST_EVENT = "ajet:service-request";

const EXTRAS = ["catering", "transfers", "camper", "photography"] as const;
type Extra = (typeof EXTRAS)[number];
const SIMPLE_SERVICE_NAMES: Record<Locale, Partial<Record<CharterServiceId, string>>> = {
  mn: { "airport-express": "Нисэх буудал ↔ хот", "air-ambulance": "Эмнэлгийн нислэг", "photo-film": "Агаарын зураг авалт", "scenic-tour": "Үзэсгэлэнт газраар аялал", "special-events": "Онцгой үйл явдал", "resort-transfers": "Амралтын газар руу", "guest-transfers": "Зочин тосох, хүргэх", hunting: "Ан агнуурын аялал" },
  en: { "airport-express": "Airport ↔ Ulaanbaatar", "air-ambulance": "Medical flight", "photo-film": "Aerial photography", "scenic-tour": "Scenic tour", "special-events": "Special occasion", "resort-transfers": "Resort transfer", "guest-transfers": "Guest pick-up or drop-off", hunting: "Hunting trip" },
};
// Each extra's card photo is the "choice-<id>" slot (admin Photos), so one upload changes every place it shows.
type ExtraPhoto = { src: string; alt: string; style: CSSProperties; "data-slot": string };
export type ExtraPhotos = Partial<Record<Extra, ExtraPhoto>>;
const EXTRA_PARTNER: Partial<Record<Extra, string>> = { camper: "The Apollo", photography: "March Nine" };

export type RequestService = "charter" | CharterServiceId;
/** What another part of the site can fill in: the service, chosen places (the hero bar), destinations by name (a tour, the planner, a
 *  destination link), the day, time, people, extras and a note. */
export type BookingPrefill = {
  service?: RequestService; departure?: FlightLocation; places?: FlightLocation[]; stops?: { name: string; region?: string; notes?: string }[];
  scope?: FlightScope; country?: CountryId; date?: string; time?: string; pax?: number; note?: string; extras?: Extra[];
};

/** `from`: the card the button sits in, for the pop-up to grow out of (lib/grow-open.ts). */
type ServiceRequestDetail = { id: CharterServiceId; from: Element | null };

/** A button that opens the request with one service chosen. */
export function ServiceRequestButton({ serviceId, className, children }: { serviceId: CharterServiceId; className?: string; children: ReactNode }) {
  return (
    <button type="button" className={className} onClick={(event) => window.dispatchEvent(new CustomEvent<ServiceRequestDetail>(SERVICE_REQUEST_EVENT,
      { detail: { id: serviceId, from: event.currentTarget.closest("li") } }))}>
      {children}
    </button>
  );
}

/** "Partner" with the partner's logo on a white plate, for a service run with a partner (several ids show one plate each). */
export function PartnerBadge({ locale, id }: { locale: Locale; id: PartnerId | PartnerId[] }) {
  const ids = Array.isArray(id) ? id : [id];
  const words = pageText[locale === "mn" ? "mn" : "en"].serviceRequest;
  return (
    <p className="partner-badge">
      <span className="partner-badge__label">{ids.length > 1 ? words.partners : words.partner}</span>
      {ids.map((item) => <span className="partner-badge__plate" key={item}><PartnerMark id={item} size="md" /></span>)}
    </p>
  );
}

/**
 * The request as a pop-up (#booking). It opens from "Book Now" and every #booking link, from the hero bar (filled in), and from a
 * service's Book button (that service chosen, growing out of its card). Escape, × or a click outside closes it.
 */
export function RequestDialog({ locale, intro, replyTime, services, extraPhotos }: {
  locale: Locale; intro?: string; replyTime: string; services: CharterService[]; extraPhotos?: ExtraPhotos;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [prefill, setPrefill] = useState<BookingPrefill>({});
  const [round, setRound] = useState(0);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const open = () => { if (!element.open) element.showModal(); };
    const fromHash = () => { if (window.location.hash === "#booking") open(); };
    // A click on any link to #booking opens it, also when the address already ends in #booking (no hashchange then).
    const onClick = (event: MouseEvent) => {
      const href = (event.target as Element | null)?.closest?.("a[href]")?.getAttribute("href") ?? "";
      if (href === "#booking" || href.endsWith(`/${locale}#booking`)) { event.preventDefault(); open(); }
    };
    // A new prefill starts a fresh form (the key changes); a plain #booking link keeps what was typed.
    const onPrefill = (event: Event) => { setPrefill((event as CustomEvent<BookingPrefill>).detail ?? {}); setRound((value) => value + 1); open(); };
    const onService = (event: Event) => {
      const { id, from } = (event as CustomEvent<ServiceRequestDetail>).detail;
      growOpen(element, from, () => flushSync(() => { setPrefill({ service: id }); setRound((value) => value + 1); }));
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    window.addEventListener(BOOKING_PREFILL_EVENT, onPrefill);
    window.addEventListener(SERVICE_REQUEST_EVENT, onService);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", fromHash);
      window.removeEventListener(BOOKING_PREFILL_EVENT, onPrefill);
      window.removeEventListener(SERVICE_REQUEST_EVENT, onService);
      document.removeEventListener("click", onClick);
    };
  }, [locale]);

  // Closing removes #booking from the address, so the next link opens it again.
  const onClose = () => { if (window.location.hash === "#booking") history.replaceState(null, "", window.location.pathname + window.location.search); };
  return (
    <dialog ref={dialog} id="booking" className="booking-dialog" aria-labelledby="booking-title" onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) growClose(dialog.current); }}>
      <div className="booking-dialog__inner">
        <div className="booking-dialog__head">
          <div>
            <h2 id="booking-title">{charterFormText[locale].title}</h2>
            {intro && <p className="booking-dialog__intro">{intro}</p>}
          </div>
          <button type="button" className="booking-dialog__close" aria-label={serviceRequestText[locale].close} onClick={() => growClose(dialog.current)}>×</button>
        </div>
        <RequestForm key={round} locale={locale} replyTime={replyTime} services={services} extraPhotos={extraPhotos} initial={prefill} />
      </div>
    </dialog>
  );
}

function Pills({ label, options, value, onChange, invalid, field }: {
  label: string; options: readonly { id: string; label: string }[]; value: string; onChange: (id: string) => void; invalid?: boolean; field?: string;
}) {
  return (
    <div className="sr-field sr-wide" data-field={field} data-invalid={invalid || undefined}>
      <span className="sr-label">{label}</span>
      <div className="sr-pills" role="group" aria-label={label}>
        {options.map((option) => <button key={option.id} type="button" aria-pressed={value === option.id} onClick={() => onChange(option.id)}>{option.label}</button>)}
      </div>
    </div>
  );
}

/** Photo cards for the resorts or the cars: one radio per card. */
function PhotoChoice({ label, items, value, onChange, invalid, kind, field }: {
  label: string; items: { id: string; name: string; small?: string; photos: string[] }[]; value: string; onChange: (name: string) => void;
  invalid?: boolean; kind: "resort" | "vehicle"; field: string;
}) {
  return (
    <div className="sr-field sr-wide" data-field={field} data-invalid={invalid || undefined}>
      <span className="sr-label">{label}</span>
      <div className={`${kind}-cards`} role="radiogroup" aria-label={label}>
        {items.map((item, index) => (
          <button key={item.id} type="button" className={`${kind}-card`} role="radio" aria-checked={value === item.name} onClick={() => onChange(item.name)}>
            {kind === "resort" ? (
              <>
                <span className="resort-card__media" aria-hidden="true">
                  {item.photos.length > 0 && <TileSlideshow className="resort-card__photo" images={item.photos} alt="" intervalMs={3600} delayMs={index * 700} />}
                </span>
                <span className="resort-card__name">{item.name}</span>
              </>
            ) : (
              <>
                <img className="vehicle-card__photo" src={item.photos[0]} alt="" width="800" height="450" loading="lazy" />
                <span className="vehicle-card__text"><span className="vehicle-card__name">{item.name}</span><small>{item.small}</small></span>
              </>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

/** One end of the airport flight: shows the chosen site's short name and opens that side's sites. Arrows move, Enter chooses, Escape closes. */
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
        onClick={() => { if (open) setOpen(false); else { setActive(Math.max(0, options.indexOf(value))); setOpen(true); } }}>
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

const localDay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
type Stop = { id: string; place: FlightLocation | null };
/** Resort and hunting flights usually leave from Ulaanbaatar, so the departure starts there (it can be changed). */
const startsInUb = (service: RequestService) => service === "resort-transfers" || service === "hunting";

export default function RequestForm({ locale, replyTime, services, extraPhotos = {}, initial = {} }: {
  locale: Locale; replyTime: string; services: CharterService[]; extraPhotos?: ExtraPhotos; initial?: BookingPrefill;
}) {
  const t = charterFormText[locale];
  const s = serviceRequestText[locale];
  const words = pageText[locale === "mn" ? "mn" : "en"].serviceRequest;
  const ub = () => administrativePlace("from", "ulaanbaatar", undefined, locale);
  const first: RequestService = initial.service && (initial.service === "charter" || services.some((item) => item.id === initial.service)) ? initial.service : "charter";

  const [service, setService] = useState<RequestService>(first);
  const [scope, setScope] = useState<FlightScope>(initial.scope ?? (initial.country ? "international" : "domestic"));
  const [from, setFrom] = useState<FlightLocation | null>(() => (initial.departure ? { ...initial.departure, id: "from" } : startsInUb(first) ? ub() : null));
  const [stops, setStops] = useState<Stop[]>(() => {
    if (initial.places?.length) return initial.places.slice(0, MAX_STOPS).map((place, index) => ({ id: `stop-${index}`, place: { ...place, id: `stop-${index}` } }));
    if (initial.stops?.length) {
      return initial.stops.slice(0, MAX_STOPS).map((stop, index) => ({
        id: `stop-${index}`, place: { id: `stop-${index}`, type: "custom" as const, locationName: stop.name.slice(0, 120), region: stop.region, notes: stop.notes },
      }));
    }
    return [{ id: "stop-0", place: null }];
  });
  const [country, setCountry] = useState<CountryId | "">(initial.country ?? "");
  const [city, setCity] = useState("");
  const [choice, setChoice] = useState<Record<string, string>>({});
  const [date, setDate] = useState(() => (initial.date && /^\d{4}-\d{2}-\d{2}$/.test(initial.date) ? initial.date : ""));
  const [time, setTime] = useState(initial.time && DEPARTURE_TIMES.includes(initial.time) ? initial.time : "");
  // The number shown: passengers, or for the medical flight the people going with the patient.
  const [count, setCount] = useState(() => (initial.pax ? Math.min(Math.max(Math.round(initial.pax), 1), MAX_PASSENGERS) : first === "air-ambulance" ? 0 : 1));
  const [extras, setExtras] = useState<Extra[]>(initial.extras ?? []);
  const [contact, setContact] = useState({ name: "", phone: "", email: "" });
  const [notes, setNotes] = useState(initial.note?.slice(0, 900) ?? "");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");
  const [invalid, setInvalid] = useState<string[]>([]);
  const [reference, setReference] = useState("");
  const [attempt, setAttempt] = useState(0);
  // The idempotency key stays the same while the same request is sent again (a double click, a retry), and is new for a changed one.
  const sent = useRef<{ body: string; key: string } | null>(null);
  const bad = (field: string) => invalid.includes(field);

  // The visitor's own details from earlier in this tab come back after the page has started (reading them while rendering would
  // make the browser's first render differ from the server's HTML).
  useEffect(() => {
    const memory = readTrip();
    if (memory.name || memory.phone || memory.email) setContact({ name: memory.name ?? "", phone: memory.phone ?? "", email: memory.email ?? "" });
  }, []);

  const changed = (field?: string) => { setMessage(""); if (field) setInvalid((list) => list.filter((item) => item !== field)); };
  const pick = (field: string, value: string) => { changed(field); setChoice((current) => ({ ...current, [field]: value })); };
  // Another service: its own destination starts empty; the day, time, people, extras, contact details and notes stay.
  const chooseService = (next: RequestService) => {
    if (next === service) return;
    changed(); setService(next); setChoice({}); setInvalid([]); setMessage("");
    setFrom(startsInUb(next) ? ub() : null); setStops([{ id: "stop-0", place: null }]);
    if (next === "air-ambulance") setCount(0);
    else if (service === "air-ambulance") setCount(1);
    if (next === "guest-transfers") setExtras([]);
    if (next === "photo-film") setExtras((current) => current.filter((item) => item !== "photography"));
  };

  const svc = services.find((item) => item.id === service);
  const abroad = service === "charter" && scope === "international";
  const people = service === "air-ambulance" ? 1 + count : count;
  const airportSites = svc?.groups?.[0]?.items.map((item) => item[locale]) ?? [];
  const citySites = svc?.groups?.[1]?.items.map((item) => item[locale]) ?? [];
  const toCity = choice.direction !== "toAirport";
  const withTerelj = choice.terelj !== "off";
  const shownExtras = service === "guest-transfers" ? [] : EXTRAS.filter((id) => !(service === "photo-film" && id === "photography"));

  /** Checks the answers and builds what /api/quote expects, or names every missing answer (all are marked at once). */
  function build(): { body: Record<string, unknown> } | { problem: string; fields: string[] } {
    const missing: { field: string; problem: string }[] = [];
    const need = (ok: unknown, field: string, problem: string = s.needChoice) => { if (!ok) missing.push({ field, problem }); };
    const lines: string[] = [];
    let body: Record<string, unknown> = {};
    const named = (name: string): FlightLocation => ({ id: "place", type: "custom", locationName: name.slice(0, 120) });
    switch (service) {
      case "charter": {
        need(from, "from", t.needFrom);
        if (abroad) {
          need(country, "country", t.needCountry);
          const place = from && country ? internationalPlace("abroad", country, city, locale) : null;
          if (from && place) body = { service: "charter", scope, departure: from, stops: [place], tripType: "one-way" };
          break;
        }
        stops.forEach((stop) => need(stop.place, stop.id, t.needStops));
        const chosen = stops.map((stop) => stop.place).filter((place): place is FlightLocation => !!place);
        if (!from || chosen.length !== stops.length) break;
        const keys = [from, ...chosen].map(placeKey);
        const repeat = keys.findIndex((value, index) => index > 0 && value === keys[index - 1]);
        if (repeat > 0) { need(false, stops[repeat - 1].id, repeat === 1 ? t.sameAsFrom : t.repeated); break; }
        body = { service: "charter", scope, departure: from, stops: chosen, tripType: "one-way" };
        break;
      }
      case "airport-express":
        need(choice.airport, "airport"); need(choice.city, "city");
        if (!choice.airport || !choice.city) break;
        lines.push(`${s.direction}: ${toCity ? s.toCity : s.toAirport}`);
        body = { service: "charter", from: toCity ? choice.airport : choice.city, to: toCity ? choice.city : choice.airport, roundTrip: false };
        break;
      case "air-ambulance":
        // The chosen hospital is the destination, so only the pick-up place is asked.
        need(from, "from", s.needPlace); need(choice.provider, "provider", s.needProvider);
        if (!from || !choice.provider) break;
        lines.push(`${s.companions}: ${count}`);
        body = { service: "charter", departure: from, stops: [named(choice.provider)], tripType: "one-way" };
        break;
      case "photo-film":
      case "special-events": {
        need(from, "from", s.needPlace);
        if (!from) break;
        // Leaves from Ulaanbaatar and comes back; a place in Ulaanbaatar itself is sent by name, not as "Ulaanbaatar → Ulaanbaatar".
        const start = ub();
        body = start && placeKey(start) !== placeKey(from)
          ? { service: "charter", departure: start, stops: [from], tripType: "round-trip" }
          : { service: "charter", from: from.locationName, to: `${from.locationName} · ${svc?.title[locale] ?? ""}`.slice(0, 120), roundTrip: false };
        break;
      }
      case "scenic-tour":
        lines.push(`${s.duration}: ${choice.duration ?? s.durations[0]}`);
        body = { service: "charter", from: words.ulaanbaatar, to: withTerelj ? `${words.tsonjinBoldog} → ${s.terelj}` : words.tsonjinBoldog, roundTrip: true };
        break;
      case "resort-transfers":
        need(from, "from", s.needPlace); need(choice.resort, "resort");
        if (!from || !choice.resort) break;
        body = { service: "charter", departure: from, stops: [named(choice.resort)], tripType: "one-way" };
        break;
      case "guest-transfers": {
        // A ground transfer by car: sent as the vehicle request with the transfers extra (lib/journey.ts).
        const pickup = (choice.pickup ?? "").trim();
        need(choice.vehicle, "vehicle", s.needVehicle); need(pickup.length >= 2, "pickup", s.needPickup); need(choice.drop, "drop");
        if (!choice.vehicle || pickup.length < 2 || !choice.drop) break;
        lines.push(`${s.vehicle}: ${choice.vehicle}`);
        body = { service: "vehicle", extras: ["transfers"], from: pickup.slice(0, 120), to: choice.drop, roundTrip: false };
        break;
      }
      case "hunting":
        need(from, "from", s.needPlace); need(stops[0].place, "area", s.needPlace);
        if (!from || !stops[0].place) break;
        body = { service: "charter", departure: from, stops: [stops[0].place], tripType: "one-way" };
        break;
    }
    need(date && date >= localDay(), "date", t.needDate);
    need(contact.name.trim().length >= 2, "name", t.needName);
    need(/^[0-9+()\-\s]{6,30}$/.test(contact.phone.trim()), "phone", t.needPhone);
    need(!contact.email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim()), "email", t.needEmail);
    if (missing.length) return { problem: missing.length > 1 ? s.needAll : missing[0].problem, fields: missing.map((item) => item.field) };
    const note = [svc?.title[locale], ...lines, notes.trim()].filter(Boolean).join("\n").slice(0, 1000);
    return {
      body: {
        ...body, extras: [...new Set([...((body.extras as string[] | undefined) ?? []), ...extras])], locale, date, time, pax: people,
        name: contact.name.trim(), phone: contact.phone.trim(), email: contact.email.trim(), notes: note,
      },
    };
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending" || state === "sent") return;
    const built = build();
    // Every missing answer is marked and shaken once, and focus moves to the first (lib/motion.ts).
    if ("problem" in built) { setMessage(built.problem); setInvalid(built.fields); setState("error"); flagInvalid(event.currentTarget); return; }
    const data = new FormData(event.currentTarget);
    const payload = JSON.stringify(built.body);
    if (sent.current?.body !== payload) sent.current = { body: payload, key: requestId() };
    const idempotencyKey = sent.current.key;
    setState("sending"); setMessage("");
    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...built.body, idempotencyKey, website: data.get("website"), token: data.get("cf-turnstile-response") ?? undefined }),
      });
      const result = (await response.json().catch(() => ({ ok: false }))) as { ok: boolean; id?: string; error?: string };
      if (response.ok && result.ok) {
        saveTrip({ name: contact.name.trim() || undefined, phone: contact.phone.trim() || undefined, email: contact.email.trim() || undefined });
        // The button shows its check and "Sent" first, then the confirmation replaces the form.
        setReference(result.id ?? ""); setState("sent"); window.setTimeout(() => setState("ok"), SUCCESS_HOLD_MS); return;
      }
      if (result.error === "date_unavailable") { setMessage(t.fullDay); setInvalid(["date"]); }
      else setMessage(requestFeedback(result.error, result.id, locale));
    } catch {
      setMessage(requestFeedback(undefined, undefined, locale));
    }
    sent.current = null; setAttempt((value) => value + 1); setState("error");
  }

  if (state === "ok") {
    return (
      <div className="bk-done" role="status">
        <h3>{t.okTitle}</h3>
        <p>{t.ok}</p>
        {reference && <p>{t.reference}: <strong>{reference}</strong></p>}
        {replyTime && <p className="bk-muted">{replyTime}</p>}
      </div>
    );
  }

  const place = (label: string, value: FlightLocation | null, set: (next: FlightLocation) => void, field: string) => (
    <div className="sr-field" data-field={field}>
      <LocationPicker locale={locale} label={label} value={value} entryId={`rq-${field}`} invalid={bad(field)} onChange={(next) => { changed(field); set({ ...next, id: field }); }} />
    </div>
  );
  const fromField = (label: string = t.from) => place(label, from, setFrom, "from");
  const setStop = (id: string, next: FlightLocation) => setStops((current) => current.map((item) => (item.id === id ? { id, place: next } : item)));
  const siteEnd = (side: "airport" | "city", label: string) => (
    <div className="sr-field" data-field={side}>
      <SitePicker label={label} options={side === "airport" ? airportSites : citySites} value={choice[side] ?? ""} onChange={(value) => pick(side, value)} invalid={bad(side)} placeholder={s.choose} />
    </div>
  );
  const countLabel = service === "air-ambulance" ? s.companions : service === "photo-film" ? s.crew : service === "special-events" || service === "guest-transfers" ? s.guests : t.pax;
  const notesLabel = service === "airport-express" ? s.flight : service === "air-ambulance" ? s.condition : service === "photo-film" ? s.brief
    : service === "special-events" ? s.wishes : service === "guest-transfers" ? s.transferNote : service === "hunting" ? s.organiser : t.notes;

  // Only this part changes with the service.
  let destination: ReactNode = null;
  switch (service) {
    case "charter":
      destination = (
        <>
          <div className="sr-pills sr-wide" role="group" aria-label={t.scope}>
            <button type="button" aria-pressed={!abroad} onClick={() => { changed(); setScope("domestic"); }}>{t.domestic}</button>
            <button type="button" aria-pressed={abroad} onClick={() => { changed(); setScope("international"); }}>{t.international}</button>
          </div>
          {fromField()}
          {abroad ? (
            <div className="sr-field" data-field="country">
              <OptionPicker label={t.to} value={country} placeholder={t.country} invalid={bad("country")}
                options={internationalCountries.map((item) => ({ value: item.id, label: item[locale], hint: item.hint[locale] }))}
                onChange={(value) => { changed("country"); setCountry(value as CountryId); }} />
            </div>
          ) : stops.map((stop, index) => (
            <div key={stop.id} className="sr-field rq-stop" data-field={stop.id}>
              <LocationPicker locale={locale} label={index === 0 ? t.to : `${t.stop} ${index + 1}`} value={stop.place} entryId={`rq-${stop.id}`} invalid={bad(stop.id)}
                onChange={(next) => { changed(stop.id); setStop(stop.id, { ...next, id: stop.id }); }} />
              {index > 0 && <button type="button" className="rq-stop__remove" aria-label={`${t.remove}: ${t.stop} ${index + 1}`} onClick={() => { changed(); setStops((current) => current.filter((item) => item.id !== stop.id)); }}>×</button>}
            </div>
          ))}
          {abroad
            ? <label className="bk-notes sr-wide">{t.city}<input maxLength={80} value={city} placeholder={t.cityPh} onChange={(event) => { changed(); setCity(event.target.value); }} /></label>
            : stops.length < MAX_STOPS && <button type="button" className="cf-add rq-add sr-wide" onClick={() => { changed(); setStops((current) => [...current, { id: `stop-${Date.now()}`, place: null }]); }}>{t.add}</button>}
        </>
      );
      break;
    case "airport-express":
      // One route line: from ⇄ to. The swap button turns the direction round (airport → city or city → airport).
      destination = (
        <div className="sr-trip sr-wide">
          {toCity ? siteEnd("airport", s.from) : siteEnd("city", s.from)}
          <button type="button" className="sr-swap" aria-label={s.swap} title={s.swap} onClick={() => pick("direction", toCity ? "toAirport" : "toCity")}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h15l-4-4M20 16H5l4 4" /></svg>
          </button>
          {toCity ? siteEnd("city", s.to) : siteEnd("airport", s.to)}
        </div>
      );
      break;
    case "air-ambulance":
      destination = (
        <>
          {fromField(s.pickup)}
          <Pills label={s.provider} field="provider" value={choice.provider ?? ""} onChange={(value) => pick("provider", value)} invalid={bad("provider")}
            options={(svc?.providers ?? []).map((id) => ({ id: partners[id].name, label: partners[id].name }))} />
          <p className="cf-notice sr-wide">{s.noticeTimes}</p>
        </>
      );
      break;
    case "photo-film":
      destination = fromField(s.location);
      break;
    case "special-events":
      destination = fromField(s.place);
      break;
    case "scenic-tour":
      destination = (
        <>
          <div className="sr-route sr-wide">
            <span className="sr-label">{s.route}</span>
            <span className="sr-stops">
              {words.ulaanbaatar} → {words.tsonjinBoldog}
              {withTerelj ? (
                <> → <span className="sr-stop">{s.terelj}
                  <button type="button" aria-label={s.removeTerelj} title={s.removeTerelj} onClick={() => pick("terelj", "off")}>
                    <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                  </button>
                </span></>
              ) : (
                <button type="button" className="sr-stop-add" onClick={() => pick("terelj", "on")}>+ {s.terelj}</button>
              )}
            </span>
          </div>
          <Pills label={s.duration} value={choice.duration ?? s.durations[0]} onChange={(value) => pick("duration", value)} options={s.durations.map((item) => ({ id: item, label: item }))} />
        </>
      );
      break;
    case "resort-transfers":
      destination = (
        <>
          {fromField()}
          <PhotoChoice kind="resort" field="resort" label={s.resort} value={choice.resort ?? ""} onChange={(value) => pick("resort", value)} invalid={bad("resort")}
            items={resortCards.map((resort) => ({ id: resort.id, name: resort.name[locale], photos: resort.photos }))} />
        </>
      );
      break;
    case "guest-transfers":
      destination = (
        <>
          <PhotoChoice kind="vehicle" field="vehicle" label={s.vehicle} value={choice.vehicle ?? ""} onChange={(value) => pick("vehicle", value)} invalid={bad("vehicle")}
            items={transferVehicles.map((vehicle) => ({ id: vehicle.id, name: vehicle.name[locale], small: vehicle.kind[locale], photos: [vehicle.image] }))} />
          <label className="bk-notes sr-wide" data-field="pickup" data-invalid={bad("pickup") || undefined}>{s.pickupPlace}
            <input value={choice.pickup ?? ""} maxLength={120} placeholder={s.pickupPh} onChange={(event) => pick("pickup", event.target.value)} />
          </label>
          <Pills label={s.dropPlace} field="drop" value={choice.drop ?? ""} onChange={(value) => pick("drop", value)} invalid={bad("drop")}
            options={(svc?.groups?.[0]?.items ?? []).map((item) => ({ id: item[locale], label: item[locale] }))} />
        </>
      );
      break;
    case "hunting":
      destination = <>{fromField()}{place(s.huntArea, stops[0].place, (next) => setStop(stops[0].id, next), "area")}</>;
      break;
  }

  return (
    <form className="sr-form rq" onSubmit={submit} noValidate aria-label={t.title}>
      <label className="sr-field sr-wide rq-service" htmlFor="request-service">
        <span className="sr-label">{t.servicePrompt ?? (locale === "mn" ? "Та ямар нислэг хүсэж байна вэ?" : "What kind of flight do you need?")}</span>
        <select id="request-service" value={service} onChange={(event) => chooseService(event.target.value as RequestService)}>
          <option value="charter">{t.charter}</option>
          {services.map((item) => <option key={item.id} value={item.id}>{SIMPLE_SERVICE_NAMES[locale][item.id] ?? item.title[locale]}</option>)}
        </select>
      </label>

      <div className="sr-grid">{destination}</div>

      <div className="sr-grid sr-grid--quick rq-when">
        <div className="sr-field sr-dates" data-field="date">
          <TripDates locale={locale} label={t.date} roundTrip={false} departure={date} returnDate="" passengers={people} invalid={bad("date")}
            onChange={(next) => { changed("date"); setDate(next); }} />
        </div>
        <div className="sr-field sr-dates">
          <TripTime locale={locale} label={t.time} flexible={t.flexible} times={DEPARTURE_TIMES.filter((slot) => slot.endsWith(":00"))} value={time}
            note={nightNote[locale]} onChange={(next) => { changed(); setTime(next); }} />
        </div>
        <div className="sr-field">
          <div className="lp-trigger sr-box" role="group" aria-label={countLabel}>
            <span className="lp-trigger__label" aria-hidden="true">{countLabel}</span>
            <div className="hb-count__controls sr-count">
              <button type="button" aria-label={t.fewer} disabled={count <= (service === "air-ambulance" ? 0 : 1)} onClick={() => { changed(); setCount(count - 1); }}>−</button>
              <output aria-live="polite">{count}</output>
              <button type="button" aria-label={t.more} disabled={people >= MAX_PASSENGERS} onClick={() => { changed(); setCount(count + 1); }}>+</button>
            </div>
          </div>
        </div>
      </div>
      {service !== "guest-transfers" && people > SEATS_PER_HELICOPTER && <p className="cf-notice">{t.both}</p>}

      <div className="bk-fields">
        <label data-field="name" data-invalid={bad("name") || undefined}>{t.name}<input autoComplete="name" maxLength={80} value={contact.name} onChange={(event) => { changed("name"); setContact({ ...contact, name: event.target.value }); }} /></label>
        <label data-field="phone" data-invalid={bad("phone") || undefined}>{t.phone}<input type="tel" inputMode="tel" autoComplete="tel" maxLength={30} placeholder="9911 2233" value={contact.phone} onChange={(event) => { changed("phone"); setContact({ ...contact, phone: event.target.value }); }} /></label>
        <label data-field="email" data-invalid={bad("email") || undefined}>{s.email}<input type="email" autoComplete="email" maxLength={120} placeholder="name@example.com" value={contact.email} onChange={(event) => { changed("email"); setContact({ ...contact, email: event.target.value }); }} /></label>
      </div>
      <details className="rq-more">
        <summary>{t.moreOptions ?? (locale === "mn" ? "Нэмэлт хүсэлт (заавал биш)" : "More options (optional)")}</summary>
        <div className="rq-more__body">
          {shownExtras.length > 0 && (
            <fieldset className="bk-addons cf-extras">
              <legend>{t.extras}</legend>
              <div className="cf-extras__grid">
                {shownExtras.map((id) => {
                  const photo = extraPhotos[id];
                  return (
                    <button key={id} type="button" className="cf-extra" aria-pressed={extras.includes(id)}
                      onClick={() => { changed(); setExtras((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id])); }}>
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
          )}
          <label className="bk-notes">{notesLabel}<textarea rows={3} maxLength={900} placeholder={service === "special-events" ? s.occasionPh : service === "charter" ? t.notesPh : undefined}
            value={notes} onChange={(event) => { changed(); setNotes(event.target.value); }} /></label>
        </div>
      </details>

      {SITE_KEY && <RequestChallenge key={attempt} siteKey={SITE_KEY} />}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp" />
      <p className="bk-error" aria-live="polite">{state === "error" ? message : ""}</p>
      <div className="bk-send">
        <p className="bk-muted"><span>{t.notConfirmed}</span> <span>{replyTime}</span></p>
        <SubmitButton className="hb-go bk-send__button" state={submitState(state)} locale={locale}>{t.send}</SubmitButton>
      </div>
    </form>
  );
}
