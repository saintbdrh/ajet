"use client";
import { requestId as createRequestId } from "@/lib/request-id";
import Script from "next/script";
import OptionPicker from "@/components/booking/OptionPicker";
import SubmitButton, { submitState } from "@/components/SubmitButton";
import { shake, SUCCESS_HOLD_MS } from "@/lib/motion";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/i18n";
import { experienceCopy } from "@/lib/experiences";
import { tripTimeText } from "@/lib/text/trip-time";

type Captcha = { render: (host: HTMLElement, options: Record<string, unknown>) => string; remove: (id: string) => void; reset: (id: string) => void };
const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/** An open posting a visitor can apply for. */
export type PublicJob = { id: string; title: string };

export default function CareerInterestForm({ locale, enabled, jobs = [], defaultJob = "" }: { locale: Locale; enabled: boolean; jobs?: PublicJob[]; defaultJob?: string }) {
  const d = experienceCopy[locale];
  const [state, setState] = useState<"idle" | "sending" | "sent" | "ok" | "error">("idle");
  const [area, setArea] = useState("0");
  const [job, setJob] = useState(jobs.some((item) => item.id === defaultJob) ? defaultJob : "");
  const [token, setToken] = useState("");
  const [problem, setProblem] = useState("");
  const [cvName, setCvName] = useState("");
  const requestId = useRef<string | null>(null);
  const captchaHost = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const mountCaptcha = useCallback(() => {
    const api = (window as Window & { turnstile?: Captcha }).turnstile;
    if (siteKey && api && captchaHost.current && widget.current === null) {
      widget.current = api.render(captchaHost.current, { sitekey: siteKey, callback: setToken, "expired-callback": () => setToken(""), "error-callback": () => setToken("") });
    }
  }, []);
  useEffect(() => { mountCaptcha(); return () => { if (widget.current) (window as Window & { turnstile?: Captcha }).turnstile?.remove(widget.current); widget.current = null; }; }, [mountCaptcha]);

  const changed = () => { requestId.current = null; if (state === "error") setState("idle"); };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!enabled || state === "sending" || state === "sent") return;
    const form = new FormData(event.currentTarget);
    requestId.current ??= createRequestId(); setState("sending");
    try {
      // Sent as a form so a CV can be attached; the browser sets the multipart header itself.
      const body = new FormData();
      body.set("id", requestId.current); body.set("locale", locale); body.set("token", token);
      for (const field of ["name", "email", "phone", "area", "experience", "website", "job"]) body.set(field, String(form.get(field) ?? ""));
      body.set("consent", form.get("consent") === "on" ? "true" : "false");
      const cv = form.get("cv");
      if (cv instanceof File && cv.size > 0) body.set("cv", cv);
      const response = await fetch("/api/careers", { method: "POST", body });
      if (!response.ok) {
        const reason = await response.json().catch(() => null) as { error?: string } | null;
        throw new Error(reason?.error ?? "Could not register");
      }
      setState("sent"); window.setTimeout(() => setState("ok"), SUCCESS_HOLD_MS);
    } catch (cause) { setProblem(cause instanceof Error ? cause.message : ""); setState("error"); if (widget.current) (window as Window & { turnstile?: Captcha }).turnstile?.reset(widget.current); setToken(""); }
  }
  if (state === "ok") return <div className="career-success" role="status"><h2>{d.register}</h2><p>{d.sent}</p></div>;
  const closeLabel = tripTimeText[locale].close;
  // No heading of its own: the option button and the heading beside the form already say what it is; the label names it.
  return <form className="nf" aria-label={d.register} onSubmit={submit} onChange={changed} onInvalidCapture={(event) => shake((event.target as HTMLElement).closest("label") ?? (event.target as HTMLElement))}>
    {!enabled && <p className="cf-notice" role="status">{d.unavailable}</p>}
    <div className="bk-fields">
      <label>{d.name}<input name="name" autoComplete="name" required minLength={2} maxLength={100} /></label>
      <label>{d.email}<input name="email" type="email" autoComplete="email" required maxLength={160} /></label>
      <label>{d.phone}<input name="phone" type="tel" autoComplete="tel" maxLength={30} /></label>
    </div>
    <OptionPicker label={d.area} title={d.area} value={area} closeLabel={closeLabel} onChange={(value) => { changed(); setArea(value); }} options={d.areas.map((label, i) => ({ value: String(i), label }))} />
    <input type="hidden" name="area" value={area} />
    {jobs.length > 0 && <OptionPicker label={d.position} title={d.position} value={job} closeLabel={closeLabel} onChange={(value) => { changed(); setJob(value); }} options={[{ value: "", label: d.generalInterest }, ...jobs.map((item) => ({ value: item.id, label: item.title }))]} />}
    <input type="hidden" name="job" value={job} />
    <label className="bk-notes">{d.about}<textarea name="experience" rows={5} maxLength={2000} /></label>
    {/* The browser's own file button speaks the browser's language ("Choose File"), so a see-through input lies over our own. */}
    <label className="bk-notes">{d.cvLabel}<span className="file-pick">
      <input name="cv" type="file" accept="application/pdf,.pdf" onChange={(event) => setCvName(event.currentTarget.files?.[0]?.name ?? "")} />
      <span className="file-pick__button" aria-hidden="true">{d.cvChoose}</span>
      <span className="file-pick__name" aria-hidden="true">{cvName || d.cvNone}</span>
    </span></label>
    <label className="check"><input name="consent" type="checkbox" required /><span>{d.consent}</span></label>
    <label className="hp" aria-hidden="true">Website<input name="website" autoComplete="off" tabIndex={-1} /></label>
    {siteKey && <><Script id="careers-captcha" src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={mountCaptcha} /><div ref={captchaHost} /></>}
    {state === "error" && <p className="bk-error" aria-live="polite">{problem === "job_closed" ? d.jobClosed : problem.startsWith("cv_") ? d.cvInvalid : d.error}</p>}
    <div className="bk-send">
      <SubmitButton className="rq-send" state={submitState(state)} locale={locale} disabled={!enabled || Boolean(siteKey && !token)}>{d.submit}</SubmitButton>
      <p className="bk-muted">{d.privacy}</p>
    </div>
  </form>;
}
