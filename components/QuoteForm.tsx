"use client";
import { requestId as createRequestId } from "@/lib/request-id";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { forgetTrip, readTrip, saveTrip } from "@/lib/trip-memory";
import RequestChallenge from "@/components/RequestChallenge";
import SubmitButton, { submitState } from "@/components/SubmitButton";
import { COPIED_HOLD_MS, copyText, shake, SUCCESS_HOLD_MS } from "@/lib/motion";
import { uiText } from "@/lib/ui-text";
import { DateField, TimeField, formatDate } from "@/components/DatePicker";
import { requestFeedback } from "@/lib/request-feedback";
import Link from "next/link";
import { journeyCopy, extraIds, vehicleRentalName, type ExtraId, type RequestServiceId, type ServiceId } from "@/lib/journey";
import type { Dict, Locale } from "@/lib/i18n";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

type QuoteValues = {
  service: RequestServiceId;
  extras: ExtraId[];
  from: string;
  to: string;
  date: string;
  time: string;
  aircraft: string;
  roundTrip: boolean;
  pax: string;
  notes: string;
  name: string;
  phone: string;
  email: string;
  org: string;
};

const initialValues: QuoteValues = {
  service: "charter",
  extras: [],
  from: "",
  to: "",
  date: "",
  time: "",
  aircraft: "",
  roundTrip: false,
  pax: "1",
  notes: "",
  name: "",
  phone: "",
  email: "",
  org: "",
};

/** The editable photo of a choice card (slot choice-<id>, see lib/photos.ts photoProps). */
export type ChoicePhoto = { src: string; alt: string; style: React.CSSProperties; "data-slot": string };
type ChoicePhotos = Record<RequestServiceId | ExtraId, ChoicePhoto>;

/** One tappable card: a photo, a name and a tick. The real radio/checkbox covers the card, so keyboard and screen readers work as before. */
function ChoiceCard({ type, name, value, label, photo, checked, onChange, badge }: {
  type: "radio" | "checkbox"; name: string; value?: string; label: string; photo: ChoicePhoto; checked: boolean; onChange: () => void; badge?: string;
}) {
  return (
    <div className="choice" data-checked={checked || undefined}>
      <input type={type} name={name} value={value} checked={checked} onChange={onChange} aria-label={label} />
      <img className="choice__photo" {...photo} alt="" width="640" height="400" loading="lazy" />
      {badge && <span className="choice__badge">{badge}</span>}
      <span className="choice__body"><span className="choice__name">{label}</span><span className="choice__tick" aria-hidden="true" /></span>
    </div>
  );
}

/** Helicopter charter and photography are the main services; catering, vehicle rental and transfers are bonus add-ons. A catering or vehicle request that arrives by link still works as a standalone request. */
const mainServiceIds: RequestServiceId[] = ["charter", "photography"];

const stepCopy = {
  en: {
    eyebrow: ["01 / YOUR TRIP", "02 / YOUR NEEDS", "03 / YOUR DETAILS"],
    title: ["Where and when would you like to fly?", "Who is coming, and what do you need?", "How can we reach you?"],
    description: ["Choose the service, the route and the day.", "The number of people, any extras, and anything we should know.", "Check your request, then send it."],
    from: "Departure", to: "Destination", date: "Preferred date", time: "Preferred departure time",
    select: "Select aircraft (optional)", noPreference: "No preference", noAircraft: "Send us your route. Our team will advise on suitable aircraft after reviewing availability and flight requirements.",
    round: "Return journey", pax: "Passengers", notes: "Luggage or other requirements (optional)",
    name: "Full name", phone: "Phone", email: "Email (optional)", org: "Company (optional)",
    review: "Your journey", reviewAircraft: "Aircraft preference", reviewRound: "Return journey", yes: "Yes", no: "No",
    back: "Back", continue: "Continue", submit: "Send request", sending: "Sending request…",
    successTitle: "We have received your request", reference: "Reference", successBody: "Our team will review your request and contact you. Service availability and bookings are confirmed separately.",
    copyReference: "Copy the reference", home: "Back to the home page",
    stepOf: "of", progress: "Request progress", chosen: "Your choice", bonus: "Add-on", flexibleTime: "Flexible time", noDate: "No date chosen yet",
  },
  mn: {
    eyebrow: ["01 / АЯЛАЛ", "02 / ХЭРЭГЦЭЭ", "03 / ХОЛБОО БАРИХ"],
    title: ["Хаашаа, хэзээ нисэх вэ?", "Хэдэн хүн, юу хэрэгтэй вэ?", "Тантай хэрхэн холбогдох вэ?"],
    description: ["Үйлчилгээ, чиглэл, өдрөө сонгоно уу.", "Хүний тоо, нэмэлт үйлчилгээ, бусад хүсэлтээ бичнэ үү.", "Хүсэлтээ шалгаад илгээнэ үү."],
    from: "Хаанаас", to: "Хаашаа", date: "Нисэх өдөр", time: "Нисэх цаг",
    select: "Нисдэг тэрэг сонгох (заавал биш)", noPreference: "Багийн зөвлөгөө авна", noAircraft: "Чиглэлээ илгээгээрэй. Манай баг нислэгийн шаардлага, тухайн өдрийн боломжийг шалгаад тохирох нисдэг тэрэгний талаар мэдээлэл өгнө.",
    round: "Буцах нислэгтэй", pax: "Зорчигчдын тоо", notes: "Ачаа болон бусад хүсэлт (заавал биш)",
    name: "Овог нэр", phone: "Утас", email: "И-мэйл (заавал биш)", org: "Байгууллага (заавал биш)",
    review: "Аяллын мэдээлэл", reviewAircraft: "Сонгосон нисдэг тэрэг", reviewRound: "Буцах нислэг", yes: "Тийм", no: "Үгүй",
    back: "Буцах", continue: "Үргэлжлүүлэх", submit: "Хүсэлт илгээх", sending: "Хүсэлт илгээж байна...",
    successTitle: "Таны хүсэлтийг хүлээн авлаа", reference: "Дугаар", successBody: "Манай баг хүсэлтийг хянаад тантай холбогдоно. Үйлчилгээний боломж болон захиалгыг тусад нь баталгаажуулна.",
    copyReference: "Дугаарыг хуулах", home: "Нүүр хуудас руу буцах",
    stepOf: "/", progress: "Хүсэлтийн явц", chosen: "Таны сонголт", bonus: "Нэмэлт", flexibleTime: "Уян хатан цаг", noDate: "Огноо сонгоогүй байна",
  },
} as const;

export default function QuoteForm({
  d,
  locale,
  places,
  aircraft,
  initialRoute,
  initialService = "charter",
  initialExtras = [],
  serviceNames,
  photos,
  replyTime = "",
}: {
  d: Dict["form"];
  locale: Locale;
  places: string[];
  aircraft: string[];
  initialRoute?: { from: string; to: string; notes?: string; pax?: string; roundTrip?: boolean; date?: string; aircraft?: string };
  initialService?: RequestServiceId;
  initialExtras?: ExtraId[];
  /** Edited service names from the Text screen; built-in names when absent. */
  serviceNames?: Record<ServiceId, string>;
  /** Photos of the choice cards, from the editable photo slots. */
  photos: ChoicePhotos;
  /** When and how the team answers (Text screen, "quoteReplyTime"); shown before sending and after. */
  replyTime?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "ok" | "error">("idle");
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<QuoteValues>({ ...initialValues, ...initialRoute, service: initialService, extras: initialExtras });
  const [ref, setRef] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [stepError, setStepError] = useState("");
  const [challengeAttempt, setChallengeAttempt] = useState(0);
  const idempotencyKey = useRef<string | null>(null);
  const stepRefs = useRef<Array<HTMLFieldSetElement | null>>([]);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const copy = stepCopy[locale];
  const journey = journeyCopy[locale];
  const services: { id: RequestServiceId; name: string }[] = [
    ...journey.services.map((service) => ({ id: service.id as RequestServiceId, name: serviceNames?.[service.id] ?? service.name })),
    { id: "vehicle", name: vehicleRentalName[locale] },
  ];
  const flight = values.service === "charter";
  const [memoryReady, setMemoryReady] = useState(false);
  // Fill what the visitor already told us in this tab (the home search bar, the planner, an earlier request), but never over
  // a route that arrived with the link. Their own contact details come back for any service.
  useEffect(() => {
    const memory = readTrip();
    setValues((current) => {
      const trip = current.service === "charter";
      const fresh = trip && !current.from && !current.to;
      return {
        ...current,
        name: current.name || memory.name || "", phone: current.phone || memory.phone || "",
        email: current.email || memory.email || "", org: current.org || memory.org || "",
        ...(trip ? {
          from: current.from || memory.from || "", to: current.to || memory.to || "", date: current.date || memory.date || "",
          pax: current.pax === "1" && memory.pax ? memory.pax : current.pax,
          roundTrip: fresh && memory.roundTrip !== undefined ? memory.roundTrip : current.roundTrip,
        } : {}),
      };
    });
    setMemoryReady(true);
  }, []);
  useEffect(() => {
    if (!memoryReady || state === "ok") return;
    const contact = { name: values.name || undefined, phone: values.phone || undefined, email: values.email || undefined, org: values.org || undefined };
    if (!flight) { saveTrip(contact); return; }
    const known = readTrip();
    saveTrip({
      ...contact, from: values.from || undefined, to: values.to || undefined, date: values.date || undefined, pax: values.pax || undefined,
      // Coordinates belong to the place they were saved with; a name typed here has none.
      ...(known.from !== (values.from || undefined) ? { fromLat: undefined, fromLng: undefined } : {}),
      ...(known.to !== (values.to || undefined) ? { toLat: undefined, toLng: undefined } : {}),
    });
  }, [values, flight, state, memoryReady]);
  const vehicle = values.service === "vehicle";
  const fromLabel = flight ? copy.from : vehicle ? (locale === "mn" ? "Авах байршил" : "Pick-up location") : (locale === "mn" ? "Үйлчилгээний байршил" : "Service location");
  const toLabel = flight ? copy.to : vehicle ? (locale === "mn" ? "Очих газар / зорилго" : "Destination / purpose") : (locale === "mn" ? "Арга хэмжээ / төслийн товч" : "Occasion / project");
  const dateLabel = flight ? copy.date : vehicle ? (locale === "mn" ? "Түрээслэх өдөр" : "Rental date") : (locale === "mn" ? "Үйлчилгээний огноо" : "Preferred date");
  const timeLabel = flight ? copy.time : (locale === "mn" ? "Хүссэн цаг" : "Preferred time");
  const partyLabel = flight ? copy.pax : vehicle ? (locale === "mn" ? "Зорчигчийн тоо" : "Passengers") : (locale === "mn" ? "Зочин / оролцогчдын тоо" : "Guests / participants");
  const stepTitles = [flight ? copy.title[0] : (locale === "mn" ? "Юу, хэзээ төлөвлөж байна вэ?" : "What are you planning, and when?"), copy.title[1], copy.title[2]];
  const stepDescriptions = [flight ? copy.description[0] : (locale === "mn" ? "Үйлчилгээ, байршил, өдрөө сонгоно уу." : "Choose the service, the place and the day."), copy.description[1], copy.description[2]];
  function toggleExtra(id: ExtraId) { updateValue("extras", values.extras.includes(id) ? values.extras.filter((item) => item !== id) : [...values.extras, id]); }

  function updateValue<Key extends keyof QuoteValues>(key: Key, value: QuoteValues[Key]) {
    idempotencyKey.current = null;
    setStepError("");
    setValues((current) => ({ ...current, [key]: value }));
  }

  function validateStep(stepIndex: number) {
    const currentStep = stepRefs.current[stepIndex];
    if (!currentStep) return false;
    const invalidField = (Array.from(currentStep.querySelectorAll("input, select, textarea")) as unknown as Array<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>)
      .find((field) => !field.checkValidity());
    if (!invalidField) { setStepError(""); return true; }
    // The date is picked in a calendar and its real input is hidden, so the browser cannot show its own
    // message there (and focus used to land on the hidden input). Say it on the page and focus the calendar.
    if (invalidField.classList.contains("date-field__native")) {
      setStepError(locale === "mn" ? "Нисэх өдрөө сонгоно уу." : "Please choose a date.");
      currentStep.querySelector<HTMLElement>(".date-calendar__grid button[tabindex='0']")?.focus();
      shake(invalidField.closest<HTMLElement>(".date-field") ?? invalidField.parentElement);
      return false;
    }
    // Our own wording in the page's language (the browser's message follows its own language, not the page's).
    const label = invalidField.closest("label")?.firstChild?.textContent?.trim() ?? "";
    const v = invalidField.validity;
    const mn = locale === "mn";
    setStepError(
      v.valueMissing ? (mn ? `"${label}" талбарыг бөглөнө үү.` : `Please fill in "${label}".`)
        : v.typeMismatch ? (mn ? "И-мэйл хаягаа зөв бичнэ үү (жишээ: name@example.com)." : "Please enter a valid email (for example name@example.com).")
          : v.patternMismatch ? (mn ? "Утасны дугаараа зөв бичнэ үү (жишээ: 9911 2233)." : "Please enter a valid phone number (for example 9911 2233).")
            : v.tooShort ? (mn ? `"${label}" хэт богино байна.` : `"${label}" is too short.`)
              : v.rangeUnderflow || v.rangeOverflow ? (mn ? `"${label}" зөвшөөрөгдөх хязгаараас гарсан байна.` : `"${label}" is outside the allowed range.`)
                : invalidField.validationMessage,
    );
    invalidField.setAttribute("aria-invalid", "true");
    invalidField.setAttribute("aria-describedby", "quote-step-error");
    invalidField.focus();
    shake(invalidField.closest("label") ?? (invalidField as HTMLElement));
    return false;
  }

  /** Puts the new step's title at the top of the screen (below the fixed header) and moves focus to it. */
  function revealStep() {
    requestAnimationFrame(() => {
      const heading = headingRef.current;
      if (!heading) return;
      heading.focus({ preventScroll: true });
      const top = heading.getBoundingClientRect().top;
      if (top < 96 || top > window.innerHeight * 0.6) {
        const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: Math.max(0, top + window.scrollY - 112), behavior: smooth ? "smooth" : "auto" });
      }
    });
  }

  function nextStep() {
    if (!validateStep(step)) return;
    setStep((current) => Math.min(current + 1, copy.title.length - 1));
    revealStep();
  }

  function previousStep() {
    setStepError("");
    setStep((current) => Math.max(0, current - 1));
    revealStep();
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending" || state === "sent") return;
    if (step < copy.title.length - 1) { nextStep(); return; }

    if (!validateStep(step)) return;

    const formData = new FormData(event.currentTarget);
    const notes = [
      flight && values.aircraft && `${copy.reviewAircraft}: ${values.aircraft}`,
      values.notes.trim(),
    ].filter(Boolean).join("\n").slice(0, 1000);
    const body = {
      idempotencyKey: idempotencyKey.current ?? (idempotencyKey.current = createRequestId()),
      locale,
      service: values.service,
      extras: values.extras,
      name: values.name,
      phone: values.phone,
      email: values.email,
      org: values.org,
      from: values.from,
      to: values.to,
      roundTrip: values.roundTrip,
      date: values.date,
      time: values.time,
      pax: values.pax,
      notes,
      website: formData.get("website"),
      token: formData.get("cf-turnstile-response") ?? undefined,
    };
    setState("sending");
    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = (await response.json()) as { ok: boolean; id?: string; error?: string };
      if (response.ok && result.ok) {
        setRef(result.id ?? "");
        // The button shows its check and "Sent" first, then the confirmation replaces the form.
        setState("sent");
        window.setTimeout(() => setState("ok"), SUCCESS_HOLD_MS);
        forgetTrip(); // This trip is sent; the visitor's own details stay for the next request in this tab.
      } else {
        setErrorMessage(requestFeedback(result.error, result.id, locale));
        setChallengeAttempt((attempt) => attempt + 1);
        setState("error");
      }
    } catch {
      setErrorMessage(requestFeedback(undefined, undefined, locale));
      setChallengeAttempt((attempt) => attempt + 1);
      setState("error");
    }
  }

  if (state === "ok") {
    return (
      <section className="concierge-success" role="status" aria-live="polite">
        <p className="eyebrow">{copy.successTitle}</p>
        <h2>{copy.reference} {ref}</h2>
        {replyTime && <p><strong>{replyTime}</strong></p>}
        <p>{copy.successBody}</p>
        <p className="concierge-success__next">
          {/* "Copied" with a check for 1.5s, then the label comes back (lib/motion.ts copyText falls back where the Clipboard API is missing). */}
          <button type="button" className="link-arrow" onClick={() => { void copyText(ref).then((done) => { if (!done) return; setCopied(true); window.setTimeout(() => setCopied(false), COPIED_HOLD_MS); }); }}>
            {copied ? <span className="ajet-copied"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>{uiText[locale].copied}</span> : copy.copyReference}
          </button>
          <span className="sr-only" role="status">{copied ? uiText[locale].copied : ""}</span>
          <a className="link-arrow" href={`/${locale}`}>{copy.home}</a>
        </p>
      </section>
    );
  }

  const stepControls = [
    <>
      <div className="concierge-full" role="radiogroup" aria-labelledby="quote-service-label">
        <p className="choice-label" id="quote-service-label">{journey.serviceLabel}</p>
        <div className="choice-grid">
          {services.filter((service) => mainServiceIds.includes(service.id) || service.id === values.service).map((service) => <ChoiceCard key={service.id} type="radio" name="service" value={service.id} label={service.name} photo={photos[service.id]} checked={values.service === service.id}
            onChange={() => { idempotencyKey.current = null; setValues((current) => ({ ...current, service: service.id, extras: current.extras.filter((id) => id !== service.id) })); }} />)}
        </div>
      </div>
      <datalist id="places">{places.map((place) => <option key={place} value={place} />)}</datalist>
      <label>{fromLabel}<input name="from" list="places" value={values.from} onChange={(event) => updateValue("from", event.target.value)} required minLength={2} maxLength={120} autoComplete="off" /></label>
      <label>{toLabel}<input name="to" list="places" value={values.to} onChange={(event) => updateValue("to", event.target.value)} required minLength={2} maxLength={120} autoComplete="off" /></label>
      <div className="concierge-full"><DateField inline label={dateLabel} name="date" value={values.date} onChange={(value) => updateValue("date", value)} locale={locale} required /></div>
      <div className="concierge-full"><TimeField label={timeLabel} name="time" value={values.time} onChange={(value) => updateValue("time", value)} locale={locale} /></div>
      <p className="choice-summary concierge-full" aria-live="polite"><span>{copy.chosen}</span><strong>{values.date ? formatDate(values.date, locale) : copy.noDate} · {values.time || copy.flexibleTime}</strong></p>
      {flight && <label className="check concierge-full"><input name="roundTrip" type="checkbox" checked={values.roundTrip} onChange={(event) => updateValue("roundTrip", event.target.checked)} />{copy.round}</label>}
    </>,
    <>
      <label>{partyLabel}<input name="pax" type="number" min={1} max={flight ? 20 : 500} value={values.pax} onChange={(event) => updateValue("pax", event.target.value)} required /></label>
      <label className="concierge-full">{copy.notes}<textarea name="notes" maxLength={600} rows={4} value={values.notes} onChange={(event) => updateValue("notes", event.target.value)} /></label>
      {flight && aircraft.length > 1 ? (
        <label className="concierge-full">{copy.select}
          <select name="aircraft" value={values.aircraft} onChange={(event) => updateValue("aircraft", event.target.value)}>
            <option value="">{copy.noPreference}</option>
            {aircraft.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
      ) : flight && aircraft.length === 0 ? <p className="concierge-guidance concierge-full">{copy.noAircraft}</p> : null}
      {vehicle && <p className="concierge-guidance concierge-full">{locale === "mn" ? "Машин түрээсийн боломж, нөхцөлийг манай баг таны хүсэлтээр баталгаажуулна." : "Vehicle availability and terms are confirmed by our team with your request."}</p>}
      {!flight && !vehicle && <p className="concierge-guidance concierge-full">{locale === "mn" ? "Энэ хүсэлтэд нислэг автоматаар орохгүй. Агаарын зураг авалт хийх бол нисдэг тэрэгний үйлчилгээг үндсэн сонголт болгож, зураг авалтыг нэмэлтээр сонгоорой." : "A flight is not automatically included. For an aerial shoot, choose helicopter charter as your main service and add photography."}</p>}
      <div className="concierge-full service-extras" role="group" aria-label={journey.extrasLabel}>
        <p className="choice-label">{journey.extrasLabel}</p>
        <div className="choice-grid choice-grid--extras">{extraIds.filter((id) => id !== values.service).map((id) => <ChoiceCard key={id} type="checkbox" name={`extra-${id}`} label={journey[id]} photo={photos[id]} badge={copy.bonus} checked={values.extras.includes(id)} onChange={() => toggleExtra(id)} />)}</div>
      </div>
    </>,
    <>
      <label>{copy.name}<input name="name" value={values.name} onChange={(event) => updateValue("name", event.target.value)} required minLength={2} maxLength={80} autoComplete="name" /></label>
      <label>{copy.phone}<input name="phone" type="tel" value={values.phone} onChange={(event) => updateValue("phone", event.target.value)} required pattern="[0-9+\(\)\s\x2d]{6,30}" autoComplete="tel" /></label>
      <label>{copy.email}<input name="email" type="email" value={values.email} onChange={(event) => updateValue("email", event.target.value)} maxLength={120} autoComplete="email" /></label>
      <label>{copy.org}<input name="org" value={values.org} onChange={(event) => updateValue("org", event.target.value)} maxLength={120} autoComplete="organization" /></label>
      <div className="concierge-review concierge-full">
        <p className="eyebrow">{copy.review}</p>
        <dl>
          <div><dt>{fromLabel} / {toLabel}</dt><dd>{values.from} → {values.to}</dd></div>
          <div><dt>{dateLabel} / {timeLabel}</dt><dd>{values.date}{values.time ? ` · ${values.time}` : ""}</dd></div>
          <div><dt>{journey.serviceLabel}</dt><dd>{services.find((service) => service.id === values.service)?.name}</dd></div>
          {values.extras.length > 0 && <div><dt>{journey.extrasLabel}</dt><dd>{values.extras.map((id) => journey[id]).join(" · ")}</dd></div>}
          {flight && <div><dt>{copy.reviewAircraft}</dt><dd>{values.aircraft || copy.noPreference}</dd></div>}
          <div><dt>{partyLabel}</dt><dd>{values.pax}{flight && ` · ${copy.reviewRound}: ${values.roundTrip ? copy.yes : copy.no}`}</dd></div>
          <div><dt>{copy.name} / {copy.phone}</dt><dd>{values.name} · {values.phone}</dd></div>
          {values.email && <div><dt>{copy.email}</dt><dd>{values.email}</dd></div>}
          {values.org && <div><dt>{copy.org}</dt><dd>{values.org}</dd></div>}
          {values.notes && <div><dt>{copy.notes}</dt><dd>{values.notes}</dd></div>}
        </dl>
        <div className="concierge-review-edit">{[0,1].map(index=><button key={index} type="button" onClick={()=>{setStep(index);revealStep();}}>{locale === "mn" ? "Засах" : "Edit"}: {copy.eyebrow[index].split(" / ")[1]}</button>)}</div>
        <p className="note note--block">{locale === "mn" ? "Таны мэдээллийг хүсэлтийг хянаж, тантай холбогдоход ашиглана." : "Your details are used to review this enquiry and contact you."} <Link href={`/${locale}/privacy`}>{locale === "mn" ? "Мэдээллийн нууцлал" : "About your information"}</Link></p>
      </div>
    </>,
  ];

  return (
    <form onSubmit={onSubmit} className="form concierge-form" onInput={(event) => {
      // Typing in a field marked invalid clears the mark; the step is checked again on Continue.
      const field = event.target as HTMLElement;
      if (field.getAttribute("aria-invalid")) { field.removeAttribute("aria-invalid"); field.removeAttribute("aria-describedby"); }
    }}>
      <div className="concierge-progress" aria-label={copy.progress}>
        {copy.eyebrow.map((label, index) => (
          <span className={`concierge-progress-step${index === step ? " active" : ""}${index < step ? " complete" : ""}`} aria-current={index === step ? "step" : undefined} key={label}>
            <i>{String(index + 1).padStart(2, "0")}</i><span>{label.split(" / ")[1]}</span>
          </span>
        ))}
      </div>
      {stepControls.map((controls, index) => (
        <fieldset className="concierge-step" disabled={index !== step} ref={(element) => { stepRefs.current[index] = element; }} key={index}>
          <legend className="visually-hidden">{copy.eyebrow[index]}</legend>
          {index === step && (
            <div className="concierge-step-heading">
              <h2 ref={headingRef} tabIndex={-1}>{stepTitles[index]}</h2>
              <p>{stepDescriptions[index]}</p>
            </div>
          )}
          <div className="concierge-fields">{controls}</div>
        </fieldset>
      ))}
      {SITE_KEY && step === copy.title.length - 1 && <RequestChallenge key={challengeAttempt} siteKey={SITE_KEY} />}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp" />
      {stepError && <p className="notice err concierge-full" aria-live="polite" id="quote-step-error">{stepError}</p>}
      {state === "error" && <p className="notice err concierge-full" aria-live="polite">{errorMessage || d.err}</p>}
      <div className="concierge-actions concierge-full">
        {step > 0 && <button className="concierge-back" type="button" onClick={previousStep} disabled={state === "sending"}>← {copy.back}</button>}
        <span className="concierge-step-count">{step + 1} {copy.stepOf} {copy.title.length}</span>
        {step < copy.title.length - 1 ? (
          <button className="btn" type="button" onClick={nextStep}>{copy.continue}<span aria-hidden="true">→</span></button>
        ) : (
          <SubmitButton className="btn" state={submitState(state)} locale={locale}>{copy.submit}<span aria-hidden="true">→</span></SubmitButton>
        )}
      </div>
      {step === copy.title.length - 1 && replyTime && <p className="concierge-full concierge-reply">{replyTime}</p>}
    </form>
  );
}
