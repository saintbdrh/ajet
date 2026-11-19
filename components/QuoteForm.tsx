"use client";
import { requestId as createRequestId } from "@/lib/request-id";

import { useRef, useState, type FormEvent } from "react";
import RequestChallenge from "@/components/RequestChallenge";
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
    eyebrow: ["01 / YOUR JOURNEY", "02 / YOUR SCHEDULE", "03 / SERVICES", "04 / YOUR REQUIREMENTS", "05 / YOUR DETAILS"],
    title: ["Where are you travelling?", "When would you like to fly?", "Do you have an aircraft preference?", "Who is travelling, and what do you need?", "How can we contact you?"],
    description: ["Choose your departure and destination.", "Share a preferred date and, if known, departure time.", "An aircraft preference is optional. Availability is confirmed by our team.", "Tell us about your party and any special requirements.", "Review your plans, then send a private service enquiry."],
    from: "Departure", to: "Destination", date: "Preferred date", time: "Preferred departure time",
    select: "Select aircraft (optional)", noPreference: "No preference", noAircraft: "Send us your route. Our team will advise on suitable aircraft after reviewing availability and flight requirements.",
    round: "Return journey", pax: "Passengers", notes: "Luggage or other requirements (optional)",
    name: "Full name", phone: "Phone", email: "Email (optional)", org: "Company (optional)",
    review: "Your journey", reviewAircraft: "Aircraft preference", reviewRound: "Return journey", yes: "Yes", no: "No",
    back: "Back", continue: "Continue", submit: "Send service enquiry", sending: "Sending request…",
    successTitle: "We have received your request", reference: "Reference", successBody: "Our team will review your request and contact you. Service availability and bookings are confirmed separately.",
    stepOf: "of", progress: "Request progress", chosen: "Your choice", bonus: "Bonus", flexibleTime: "Flexible time", noDate: "No date chosen yet",
  },
  mn: {
    eyebrow: ["01 / ТАНЫ АЯЛАЛ", "02 / ХУВААРЬ", "03 / ҮЙЛЧИЛГЭЭ", "04 / ТУСГАЙ ХҮСЭЛТ", "05 / ТАНЫ МЭДЭЭЛЭЛ"],
    title: ["Хаанаас хаашаа нисэх вэ?", "Хэзээ нисэхийг хүсэж байна вэ?", "Аль нисдэг тэргийг сонгох вэ?", "Хэдэн хүн аялах вэ?", "Тантай хэрхэн холбогдох вэ?"],
    description: ["Хөөрөх болон очих газраа оруулна уу.", "Нисэх өдрөө, боломжтой бол хүссэн цагаа оруулна уу.", "Нисдэг тэрэг заавал сонгох шаардлагагүй. Тохирох нисдэг тэрэг болон тухайн өдрийн боломжийг манай баг мэдэгдэнэ.", "Зорчигчдын тоо, ачаа болон нэмэлт хэрэгцээгээ бичнэ үү.", "Аяллын мэдээллээ шалгаж, холбоо барих мэдээллээ оруулаад хүсэлтээ илгээнэ үү."],
    from: "Хаанаас", to: "Хаашаа", date: "Нисэх өдөр", time: "Нисэх цаг",
    select: "Нисдэг тэрэг сонгох (заавал биш)", noPreference: "Багийн зөвлөгөө авна", noAircraft: "Чиглэлээ илгээгээрэй. Манай баг нислэгийн шаардлага, тухайн өдрийн боломжийг шалгаад тохирох нисдэг тэрэгний талаар мэдээлэл өгнө.",
    round: "Буцах нислэгтэй", pax: "Зорчигчдын тоо", notes: "Ачаа болон бусад хүсэлт (заавал биш)",
    name: "Овог нэр", phone: "Утас", email: "И-мэйл (заавал биш)", org: "Байгууллага (заавал биш)",
    review: "Аяллын мэдээлэл", reviewAircraft: "Сонгосон нисдэг тэрэг", reviewRound: "Буцах нислэг", yes: "Тийм", no: "Үгүй",
    back: "Буцах", continue: "Үргэлжлүүлэх", submit: "Үйлчилгээний хүсэлт илгээх", sending: "Хүсэлт илгээж байна...",
    successTitle: "Таны хүсэлтийг хүлээн авлаа", reference: "Дугаар", successBody: "Манай баг хүсэлтийг хянаад тантай холбогдоно. Үйлчилгээний боломж болон захиалгыг тусад нь баталгаажуулна.",
    stepOf: "/", progress: "Хүсэлтийн явц", chosen: "Таны сонголт", bonus: "Бонус", flexibleTime: "Уян хатан цаг", noDate: "Огноо сонгоогүй байна",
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
}) {
  const [state, setState] = useState<"idle" | "sending" | "ok" | "error">("idle");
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
  const vehicle = values.service === "vehicle";
  const fromLabel = flight ? copy.from : vehicle ? (locale === "mn" ? "Авах байршил" : "Pick-up location") : (locale === "mn" ? "Үйлчилгээний байршил" : "Service location");
  const toLabel = flight ? copy.to : vehicle ? (locale === "mn" ? "Очих газар / зорилго" : "Destination / purpose") : (locale === "mn" ? "Арга хэмжээ / төслийн товч" : "Occasion / project");
  const dateLabel = flight ? copy.date : vehicle ? (locale === "mn" ? "Түрээслэх өдөр" : "Rental date") : (locale === "mn" ? "Үйлчилгээний огноо" : "Preferred date");
  const timeLabel = flight ? copy.time : (locale === "mn" ? "Хүссэн цаг" : "Preferred time");
  const partyLabel = flight ? copy.pax : vehicle ? (locale === "mn" ? "Зорчигчийн тоо" : "Passengers") : (locale === "mn" ? "Зочин / оролцогчдын тоо" : "Guests / participants");
  const stepTitles = [flight ? copy.title[0] : (locale === "mn" ? "Юу төлөвлөж байна вэ?" : "What are you planning?"), flight ? copy.title[1] : (locale === "mn" ? "Үйлчилгээг хэзээ авах вэ?" : "When do you need the service?"), locale === "mn" ? "Нэмэлт үйлчилгээ хэрэгтэй юу?" : "What else may we arrange?", copy.title[3], copy.title[4]];
  const stepDescriptions = [flight ? copy.description[0] : (locale === "mn" ? "Үйлчилгээ авах байршил болон арга хэмжээ, төслийнхөө талаар товч бичээрэй." : "Tell us the location and briefly describe your event or project."), (flight ? copy.description[1] : (locale === "mn" ? "Үйлчилгээ авах өдөр, хүссэн цагаа оруулна уу." : "Enter the preferred date and time for your service.")), journey.extrasNote, copy.description[3], copy.description[4]];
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
      currentStep.querySelector<HTMLElement>(".date-field__quick button, .date-calendar__grid button[tabindex='0']")?.focus();
      return false;
    }
    setStepError("");
    invalidField.reportValidity();
    invalidField.focus();
    return false;
  }

  function nextStep() {
    if (!validateStep(step)) return;
    setStep((current) => Math.min(current + 1, copy.title.length - 1));
    requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }));
  }

  function previousStep() {
    setStepError("");
    setStep((current) => Math.max(0, current - 1));
    requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;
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
        setState("ok");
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
        <p>{copy.successBody}</p>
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
    </>,
    <>
      <div className="concierge-full"><DateField inline label={dateLabel} name="date" value={values.date} onChange={(value) => updateValue("date", value)} locale={locale} required /></div>
      <div className="concierge-full"><TimeField label={timeLabel} name="time" value={values.time} onChange={(value) => updateValue("time", value)} locale={locale} /></div>
      <p className="choice-summary concierge-full" aria-live="polite"><span>{copy.chosen}</span><strong>{values.date ? formatDate(values.date, locale) : copy.noDate} · {values.time || copy.flexibleTime}</strong></p>
    </>,
    <>
      {flight && aircraft.length > 0 ? (
        <label className="concierge-full">{copy.select}
          <select name="aircraft" value={values.aircraft} onChange={(event) => updateValue("aircraft", event.target.value)}>
            <option value="">{copy.noPreference}</option>
            {aircraft.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
      ) : flight ? <p className="concierge-guidance concierge-full">{copy.noAircraft}</p> : null}
      {vehicle && <p className="concierge-guidance concierge-full">{locale === "mn" ? "Машин түрээсийн боломж, нөхцөлийг манай баг таны хүсэлтээр баталгаажуулна." : "Vehicle availability and terms are confirmed by our team with your request."}</p>}
      {!flight && !vehicle && <p className="concierge-guidance concierge-full">{locale === "mn" ? "Энэ хүсэлтэд нислэг автоматаар орохгүй. Агаарын зураг авалт хийх бол нисдэг тэрэгний үйлчилгээг үндсэн сонголт болгож, зураг авалтыг нэмэлтээр сонгоорой." : "A flight is not automatically included. For an aerial shoot, choose helicopter charter as your main service and add photography."}</p>}
      <div className="concierge-full service-extras" role="group" aria-label={journey.extrasLabel}>
        <p className="choice-label">{journey.extrasLabel}</p>
        <div className="choice-grid choice-grid--extras">{extraIds.filter((id) => id !== values.service).map((id) => <ChoiceCard key={id} type="checkbox" name={`extra-${id}`} label={journey[id]} photo={photos[id]} badge={copy.bonus} checked={values.extras.includes(id)} onChange={() => toggleExtra(id)} />)}</div>
      </div>
    </>,
    <>
      {flight && <label className="check concierge-full"><input name="roundTrip" type="checkbox" checked={values.roundTrip} onChange={(event) => updateValue("roundTrip", event.target.checked)} />{copy.round}</label>}
      <label>{partyLabel}<input name="pax" type="number" min={1} max={flight ? 20 : 500} value={values.pax} onChange={(event) => updateValue("pax", event.target.value)} required /></label>
      <label className="concierge-full">{copy.notes}<textarea name="notes" maxLength={600} rows={4} value={values.notes} onChange={(event) => updateValue("notes", event.target.value)} /></label>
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
        <div className="concierge-review-edit">{[0,1,2,3].map(index=><button key={index} type="button" onClick={()=>{setStep(index);requestAnimationFrame(()=>headingRef.current?.focus());}}>{locale === "mn" ? "Засах" : "Edit"}: {copy.eyebrow[index].split(" / ")[1]}</button>)}</div>
        <p className="note note--block">{locale === "mn" ? "Таны мэдээллийг хүсэлтийг хянаж, тантай холбогдоход ашиглана." : "Your details are used to review this enquiry and contact you."} <Link href={`/${locale}/privacy`}>{locale === "mn" ? "Мэдээллийн нууцлал" : "About your information"}</Link></p>
      </div>
    </>,
  ];

  return (
    <form onSubmit={onSubmit} className="form concierge-form">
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
              <p className="eyebrow">{copy.eyebrow[index]}</p>
              <h2 ref={headingRef} tabIndex={-1}>{stepTitles[index]}</h2>
              <p>{stepDescriptions[index]}</p>
            </div>
          )}
          <div className="concierge-fields">{controls}</div>
        </fieldset>
      ))}
      {SITE_KEY && step === copy.title.length - 1 && <RequestChallenge key={challengeAttempt} siteKey={SITE_KEY} />}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp" />
      {stepError && <p className="notice err concierge-full" role="alert">{stepError}</p>}
      {state === "error" && <p className="notice err concierge-full" role="alert">{errorMessage || d.err}</p>}
      <div className="concierge-actions concierge-full">
        {step > 0 && <button className="concierge-back" type="button" onClick={previousStep} disabled={state === "sending"}>← {copy.back}</button>}
        <span className="concierge-step-count">{step + 1} {copy.stepOf} {copy.title.length}</span>
        {step < copy.title.length - 1 ? (
          <button className="btn" type="button" onClick={nextStep}>{copy.continue}<span aria-hidden="true">→</span></button>
        ) : (
          <button className="btn" type="submit" disabled={state === "sending"}>{state === "sending" ? copy.sending : copy.submit}<span aria-hidden="true">→</span></button>
        )}
      </div>
    </form>
  );
}
