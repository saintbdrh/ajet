"use client";

import { useRef, useState, type FormEvent } from "react";
import RequestChallenge from "@/components/RequestChallenge";
import type { Locale } from "@/lib/i18n";
import { requestFeedback } from "@/lib/request-feedback";
import { requestId } from "@/lib/request-id";
import { workText } from "@/lib/work-text";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/** The partner and investor enquiry form of the Work With Us section. Sends a first-contact enquiry; nothing is agreed here. */
export default function BusinessInquiryForm({ locale, kind }: { locale: Locale; kind: "partner" | "investor" }) {
  const t = workText[locale];
  const [state, setState] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");
  const [reference, setReference] = useState("");
  const [attempt, setAttempt] = useState(0);
  const idempotencyKey = useRef<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "");
    setState("sending");
    setMessage("");
    try {
      const response = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: idempotencyKey.current ?? (idempotencyKey.current = requestId()),
          kind, locale,
          name: text("name"), organization: text("organization"), email: text("email"), phone: text("phone"),
          interest: text("interest"), message: text("message"), consent: form.get("consent") === "on",
          website: text("website"), token: form.get("cf-turnstile-response") ?? undefined,
        }),
      });
      const result = (await response.json()) as { ok: boolean; id?: string; error?: string };
      if (response.ok && result.ok) { setReference(result.id ?? ""); setState("ok"); return; }
      setMessage(requestFeedback(result.error, undefined, locale));
    } catch {
      setMessage(t.error);
    }
    idempotencyKey.current = null;
    setAttempt((value) => value + 1);
    setState("error");
  }

  if (state === "ok") {
    return <div className="work-done" role="status"><h4>{t.okTitle}</h4><p>{t.reference}: <strong>{reference}</strong></p><p>{t.okBody}</p></div>;
  }
  return (
    <form className="work-form" onSubmit={submit} onChange={() => { idempotencyKey.current = null; }}>
      <label className="shop-field"><span>{t.name}</span><input name="name" required minLength={2} maxLength={80} autoComplete="name" /></label>
      <label className="shop-field"><span>{t.organization}</span><input name="organization" maxLength={160} autoComplete="organization" /></label>
      <label className="shop-field"><span>{t.email}</span><input name="email" type="email" required maxLength={120} autoComplete="email" /></label>
      <label className="shop-field"><span>{t.phone}</span><input name="phone" type="tel" maxLength={30} pattern="[0-9+()\-\s]*" inputMode="tel" autoComplete="tel" /></label>
      <label className="shop-field"><span>{kind === "partner" ? t.interestPartner : t.interestInvestor}</span><input name="interest" maxLength={120} required={kind === "partner"} /></label>
      <label className="shop-field"><span>{t.message}</span><textarea name="message" required minLength={5} maxLength={3000} rows={4} /></label>
      <label className="check"><input name="consent" type="checkbox" required /><span>{t.consent}</span></label>
      {kind === "investor" && <p className="shop-note">{t.investorNote}</p>}
      {SITE_KEY && <RequestChallenge key={attempt} siteKey={SITE_KEY} />}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp" />
      <p className="shop-error" role="alert">{state === "error" ? message : ""}</p>
      <button className="fig-button fig-button--light" type="submit" disabled={state === "sending"}>{state === "sending" ? t.sending : t.send}</button>
    </form>
  );
}
