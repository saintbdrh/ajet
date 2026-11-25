"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import HeroBooking, { type BookingInitial, type BookingTrip } from "@/components/home/HeroBooking";
import RequestChallenge from "@/components/RequestChallenge";
import type { Locale } from "@/lib/i18n";
import type { PlannerPoint } from "@/lib/planner";
import { requestFeedback } from "@/lib/request-feedback";
import { requestId } from "@/lib/request-id";
import { forgetTrip, readTrip, saveTrip } from "@/lib/trip-memory";

// The booking page from the designer's Claude Design canvas ("Booking page"): the booking bar (route, dates, passengers), then one short
// "Your details" step with add-ons and Send request, and a summary of the trip beside it. It sends the same request as the step form
// (/api/quote): a request, not a booking; the team confirms everything.

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const ADDONS = ["catering", "photography", "transfers"] as const;
type Addon = (typeof ADDONS)[number];

const text = {
  en: {
    continue: "Continue to your details", step: "Step 2 of 2", title: "Your details", intro: "How should we reach you with the quote?",
    name: "Full name", namePh: "Your name", phone: "Phone", phonePh: "9911 2233", email: "Email (optional)", emailPh: "name@example.com",
    org: "Company (optional)", orgPh: "Company name", addons: "Add to your flight (optional)",
    addon: { catering: "Catering", photography: "Photo & video", transfers: "Ground transfer" } as Record<Addon, string>,
    notes: "Anything we should know? (optional)", notesPh: "Luggage, special requests, landing site details",
    notConfirmed: "This is a request, not a confirmed booking.", send: "Send request", sending: "Sending…",
    tripTitle: "Your trip", tripType: "Trip", oneWay: "One way", ret: "Return", dates: "Dates", departure: "Departure", passengers: "Passengers", none: "None",
    addonsLabel: "Add-ons", edit: "Edit trip", talk: "Prefer to talk?", chooseRoute: "Choose a route", noDate: "No date yet",
    needTrip: "Choose where you fly to and the day first, in the bar above.", needName: "Please fill in your name.", needPhone: "Please enter a valid phone number (for example 9911 2233).",
    needEmail: "Please enter a valid email (for example name@example.com).",
    okTitle: "We have received your request", reference: "Reference", okBody: "Our team will review your request and contact you. Service availability and bookings are confirmed separately.", home: "Back to the home page",
  },
  mn: {
    continue: "Мэдээллээ оруулах", step: "Алхам 2 / 2", title: "Таны мэдээлэл", intro: "Үнийн саналаа бид танд хэрхэн хүргэх вэ?",
    name: "Овог нэр", namePh: "Таны нэр", phone: "Утас", phonePh: "9911 2233", email: "И-мэйл (заавал биш)", emailPh: "name@example.com",
    org: "Байгууллага (заавал биш)", orgPh: "Байгууллагын нэр", addons: "Нислэгтээ нэмэх (заавал биш)",
    addon: { catering: "Хоолны үйлчилгээ", photography: "Зураг, видео", transfers: "Газрын тээвэр" } as Record<Addon, string>,
    notes: "Бидэнд мэдэгдэх зүйл байна уу? (заавал биш)", notesPh: "Ачаа, тусгай хүсэлт, буух талбайн мэдээлэл",
    notConfirmed: "Энэ нь хүсэлт бөгөөд баталгаажсан захиалга биш.", send: "Хүсэлт илгээх", sending: "Илгээж байна…",
    tripTitle: "Таны аялал", tripType: "Төрөл", oneWay: "Нэг тийш", ret: "Буцах", dates: "Огноо", departure: "Хөөрөх цаг", passengers: "Зорчигч", none: "Үгүй",
    addonsLabel: "Нэмэлт", edit: "Аяллаа засах", talk: "Утсаар ярих уу?", chooseRoute: "Чиглэлээ сонгоно уу", noDate: "Огноо сонгоогүй",
    needTrip: "Эхлээд дээрх мөрөөс хаашаа, хэзээ нисэхээ сонгоно уу.", needName: "Нэрээ бичнэ үү.", needPhone: "Утасны дугаараа зөв бичнэ үү (жишээ: 9911 2233).",
    needEmail: "И-мэйл хаягаа зөв бичнэ үү (жишээ: name@example.com).",
    okTitle: "Таны хүсэлтийг хүлээн авлаа", reference: "Дугаар", okBody: "Манай баг хүсэлтийг хянаад тантай холбогдоно. Үйлчилгээний боломж болон захиалгыг тусад нь баталгаажуулна.", home: "Нүүр хуудас руу буцах",
  },
} as const;

const prettyDate = (value: string, locale: Locale) =>
  new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : "en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));

export default function BookingPage({ locale, places, initial, replyTime, phone }: {
  locale: Locale; places: PlannerPoint[]; initial?: BookingInitial; replyTime: string; phone: { label: string; href: string } | null;
}) {
  const t = text[locale];
  const [trip, setTrip] = useState<BookingTrip | null>(null);
  const [form, setForm] = useState(() => ({ name: "", phone: "", email: "", org: "", notes: "" }));
  const [addons, setAddons] = useState<Addon[]>([]);
  const [state, setState] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");
  const [reference, setReference] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [primed, setPrimed] = useState(false);
  const idempotencyKey = useRef<string | null>(null);
  const details = useRef<HTMLFormElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  // The visitor's own details from earlier in this tab come back once.
  if (!primed && typeof window !== "undefined") {
    setPrimed(true);
    const memory = readTrip();
    if (memory.name || memory.phone || memory.email || memory.org) {
      setForm((current) => ({ ...current, name: memory.name ?? "", phone: memory.phone ?? "", email: memory.email ?? "", org: memory.org ?? "" }));
    }
  }

  const update = (key: keyof typeof form, value: string) => { idempotencyKey.current = null; setMessage(""); setForm((current) => ({ ...current, [key]: value })); };
  const toggleAddon = (id: Addon) => { idempotencyKey.current = null; setAddons((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id])); };
  const reveal = (element: HTMLElement | null) => element?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;
    if (!trip?.from || !trip.to || !trip.dep) { setMessage(t.needTrip); setState("error"); reveal(bar.current); return; }
    if (form.name.trim().length < 2) { setMessage(t.needName); setState("error"); return; }
    if (!/^[0-9+()\-\s]{6,30}$/.test(form.phone.trim())) { setMessage(t.needPhone); setState("error"); return; }
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) { setMessage(t.needEmail); setState("error"); return; }
    const data = new FormData(event.currentTarget);
    setState("sending");
    setMessage("");
    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: idempotencyKey.current ?? (idempotencyKey.current = requestId()),
          locale, service: "charter", extras: addons,
          name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim(), org: form.org.trim(),
          from: trip.from.name, to: trip.to.name, roundTrip: trip.roundTrip, date: trip.dep, pax: Math.min(Math.max(trip.seats, 1), 20),
          notes: [trip.extraNote, form.notes.trim()].filter(Boolean).join("\n").slice(0, 1000),
          website: data.get("website"), token: data.get("cf-turnstile-response") ?? undefined,
        }),
      });
      const result = (await response.json()) as { ok: boolean; id?: string; error?: string };
      if (response.ok && result.ok) {
        saveTrip({ name: form.name.trim() || undefined, phone: form.phone.trim() || undefined, email: form.email.trim() || undefined, org: form.org.trim() || undefined });
        forgetTrip();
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

  if (state === "ok") {
    return (
      <div className="bk-done" role="status">
        <h2>{t.okTitle}</h2>
        <p>{t.reference}: <strong>{reference}</strong></p>
        <p>{t.okBody}</p>
        {replyTime && <p>{replyTime}</p>}
        <Link className="hb-solid bk-done__home" href={`/${locale}`}>{t.home}</Link>
      </div>
    );
  }

  const route = trip?.from && trip.to ? `${trip.from.name} → ${trip.to.name}` : t.chooseRoute;
  const dates = trip?.dep ? (trip.ret ? `${prettyDate(trip.dep, locale)} – ${prettyDate(trip.ret, locale)}` : prettyDate(trip.dep, locale)) : t.noDate;
  const people = trip ? trip.pax.adults + trip.pax.children + trip.pax.infants : 1;

  return (
    <div className="bk">
      <div ref={bar} className="bk-bar">
        <HeroBooking locale={locale} places={places} initial={initial} onTripChange={setTrip} continueLabel={t.continue} onContinue={() => reveal(details.current)} />
      </div>

      <div className="bk-layout">
        <form ref={details} id="details" className="bk-form" aria-labelledby="details-title" onSubmit={submit} noValidate>
          <p className="bk-kicker">{t.step}</p>
          <h2 id="details-title">{t.title}</h2>
          <p className="bk-muted">{t.intro}</p>

          <div className="bk-fields">
            <label>{t.name}<input name="name" autoComplete="name" required minLength={2} maxLength={80} placeholder={t.namePh} value={form.name} onChange={(event) => update("name", event.target.value)} /></label>
            <label>{t.phone}<input name="phone" type="tel" inputMode="tel" autoComplete="tel" required maxLength={30} placeholder={t.phonePh} value={form.phone} onChange={(event) => update("phone", event.target.value)} /></label>
            <label>{t.email}<input name="email" type="email" autoComplete="email" maxLength={120} placeholder={t.emailPh} value={form.email} onChange={(event) => update("email", event.target.value)} /></label>
            <label>{t.org}<input name="org" autoComplete="organization" maxLength={120} placeholder={t.orgPh} value={form.org} onChange={(event) => update("org", event.target.value)} /></label>
          </div>

          <fieldset className="bk-addons">
            <legend>{t.addons}</legend>
            <div>
              {ADDONS.map((id) => <button key={id} type="button" aria-pressed={addons.includes(id)} onClick={() => toggleAddon(id)}>{t.addon[id]}</button>)}
            </div>
          </fieldset>

          <label className="bk-notes">{t.notes}<textarea name="notes" rows={4} maxLength={900} placeholder={t.notesPh} value={form.notes} onChange={(event) => update("notes", event.target.value)} /></label>

          {SITE_KEY && <RequestChallenge key={attempt} siteKey={SITE_KEY} />}
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp" />
          <p className="bk-error" role="alert">{state === "error" ? message : ""}</p>

          <div className="bk-send">
            <p className="bk-muted">{t.notConfirmed} {replyTime}</p>
            <button type="submit" className="hb-go bk-send__button" disabled={state === "sending"}>{state === "sending" ? t.sending : t.send}
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </button>
          </div>
        </form>

        <aside className="bk-summary" aria-label={t.tripTitle}>
          <p className="bk-kicker">{t.tripTitle}</p>
          <p className="bk-summary__route">{route}</p>
          <dl>
            <div><dt>{t.tripType}</dt><dd>{trip?.roundTrip === false ? t.oneWay : t.ret}</dd></div>
            <div><dt>{t.dates}</dt><dd>{dates}</dd></div>
            <div><dt>{t.departure}</dt><dd>{trip?.slot ?? ""}</dd></div>
            <div><dt>{t.passengers}</dt><dd>{people}</dd></div>
            <div><dt>{t.addonsLabel}</dt><dd>{addons.length ? addons.map((id) => t.addon[id]).join(", ") : t.none}</dd></div>
          </dl>
          <button type="button" className="hb-link bk-summary__edit" onClick={() => reveal(bar.current)}>{t.edit}</button>
          {phone && <p className="bk-summary__talk">{t.talk} <a href={phone.href}>{phone.label}</a></p>}
        </aside>
      </div>
    </div>
  );
}
