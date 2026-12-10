"use client";
import { requestId as createRequestId } from "@/lib/request-id";
import Script from "next/script";
import SubmitButton, { submitState } from "@/components/SubmitButton";
import { shake, SUCCESS_HOLD_MS } from "@/lib/motion";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/i18n";
import { experienceCopy } from "@/lib/experiences";

type Captcha = { render: (host: HTMLElement, options: Record<string, unknown>) => string; remove: (id: string) => void; reset: (id: string) => void };
const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/** An open posting a visitor can apply for. */
export type PublicJob = { id: string; title: string };

export default function CareerInterestForm({ locale, enabled, jobs = [], defaultJob = "" }: { locale: Locale; enabled: boolean; jobs?: PublicJob[]; defaultJob?: string }) {
  const d = experienceCopy[locale];
  const [state, setState] = useState<"idle" | "sending" | "sent" | "ok" | "error">("idle");
  const [token, setToken] = useState("");
  const [problem, setProblem] = useState("");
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
  return <form className="career-form" onSubmit={submit} onChange={() => { requestId.current = null; if (state === "error") setState("idle"); }} onInvalidCapture={(event) => shake((event.target as HTMLElement).closest("label") ?? (event.target as HTMLElement))}>
    <h2>{d.register}</h2>
    {!enabled && <p className="service-notice" role="status">{d.unavailable}</p>}
    <div className="career-fields"><label>{d.name}<input name="name" autoComplete="name" required minLength={2} maxLength={100} /></label><label>{d.email}<input name="email" type="email" autoComplete="email" required maxLength={160} /></label><label>{d.phone}<input name="phone" type="tel" autoComplete="tel" maxLength={30} /></label><label>{d.area}<select name="area" required>{d.areas.map((area, i) => <option key={area} value={String(i)}>{area}</option>)}</select></label></div>
    {jobs.length > 0 && <label>{d.position}<select name="job" defaultValue={jobs.some((job) => job.id === defaultJob) ? defaultJob : ""}><option value="">{d.generalInterest}</option>{jobs.map((job) => <option key={job.id} value={job.id}>{job.title}</option>)}</select></label>}
    <label>{d.about}<textarea name="experience" rows={5} maxLength={2000} /></label>
    <label>{d.cvLabel}<input name="cv" type="file" accept="application/pdf,.pdf" /></label>
    <label className="career-consent"><input name="consent" type="checkbox" required /><span>{d.consent}</span></label>
    <p className="note">{d.privacy}</p>
    <label className="hp" aria-hidden="true">Website<input name="website" autoComplete="off" tabIndex={-1} /></label>
    {siteKey && <><Script id="careers-captcha" src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={mountCaptcha} /><div ref={captchaHost} /></>}
    {state === "error" && <p className="form-error" aria-live="polite">{problem === "job_closed" ? d.jobClosed : problem.startsWith("cv_") ? d.cvInvalid : d.error}</p>}
    <SubmitButton className="btn" state={submitState(state)} locale={locale} disabled={!enabled || Boolean(siteKey && !token)}>{d.submit}</SubmitButton>
  </form>;
}
