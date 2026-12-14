"use client";

import { useEffect, useRef, useState } from "react";
import SlideToConfirm from "@/components/SlideToConfirm";
import type { Locale } from "@/lib/i18n";
import { uiText } from "@/lib/ui-text";
import { quoteResponseText as copy } from "@/lib/text/quote-response";
import { pageText } from "@/lib/text/page-text";

type Quote = {
  service?: "charter" | "catering" | "photography" | "vehicle";
  id: string;
  origin: string;
  destination: string;
  roundTrip: boolean;
  date: string;
  time: string;
  passengers: number;
  revision: number;
  amountMinor: number;
  currency: string;
  terms: string;
  expiresAt: string;
  status: string;
  bookingStatus: string;
};


export default function QuoteResponse({ locale }: { locale: Locale }) {
  const baseText = copy[locale];
  const [quote, setQuote] = useState<Quote | null>(null);
  const text = quote?.service && quote.service !== "charter" ? { ...baseText,
    eyebrow: pageText[locale === "mn" ? "mn" : "en"].quoteResponse.privateServiceQuote,
    title: pageText[locale === "mn" ? "mn" : "en"].quoteResponse.reviewYourServiceProposal,
    passengers: pageText[locale === "mn" ? "mn" : "en"].quoteResponse.guestsParticipants,
    itinerary: pageText[locale === "mn" ? "mn" : "en"].quoteResponse.locationBrief,
    date: pageText[locale === "mn" ? "mn" : "en"].quoteResponse.date, time: pageText[locale === "mn" ? "mn" : "en"].quoteResponse.time,
    approved: pageText[locale === "mn" ? "mn" : "en"].quoteResponse.quoteApprovedOurService,
    confirmed: pageText[locale === "mn" ? "mn" : "en"].quoteResponse.yourServiceBookingHas,
  } : baseText;
  const [token, setToken] = useState("");
  const linkToken = useRef<string | null>(null);
  const [error, setError] = useState("");
  const [response, setResponse] = useState<"approved" | "declined" | "">("");
  const [notificationPending, setNotificationPending] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    if (linkToken.current === null) {
      linkToken.current = window.location.hash.slice(1);
    }
    const tokenValue = linkToken.current;
    if (!tokenValue) {
      setError(text.error);
      return () => { active = false; };
    }
    setToken(tokenValue);
    void fetch("/api/quote/decision", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: tokenValue, action: "view" }),
      cache: "no-store",
    })
      .then(async (res) => {
        const body = await res.json() as { ok?: boolean; quote?: Quote; code?: string };
        if (!res.ok || !body.ok || !body.quote) {
          const message = body.code === "expired" ? text.expired
            : body.code === "answered" ? text.answered
              : body.code === "unavailable" ? text.serviceUnavailable
                : text.error;
          throw new Error(message);
        }
        if (active) setQuote(body.quote);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : text.error);
      });
    return () => { active = false; };
  }, [text.answered, text.error, text.expired, text.serviceUnavailable]);

  async function decide(action: "approve" | "decline") {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/quote/decision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, action }),
      });
      const body = await res.json() as { ok?: boolean; status?: string; code?: string; notificationPending?: boolean };
      if (!res.ok || !body.ok) {
        const message = body.code === "expired" ? text.expired
          : body.code === "answered" ? text.answered
            : body.code === "unavailable" ? text.serviceUnavailable
              : text.error;
        throw new Error(message);
      }
      setResponse(action === "approve" ? "approved" : "declined");
      setNotificationPending(body.notificationPending === true);
      if (quote) setQuote({ ...quote, status: action === "approve" ? "approved" : "declined" });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : text.error);
    } finally {
      setBusy(false);
    }
  }

  const complete = response || quote?.status === "approved" || quote?.status === "declined";
  const amount = quote ? new Intl.NumberFormat(locale === "mn" ? "mn-MN" : "en-US", {
    style: "currency",
    currency: quote.currency,
  }).format(quote.amountMinor / (10 ** (new Intl.NumberFormat("en", {
    style: "currency",
    currency: quote.currency,
  }).resolvedOptions().maximumFractionDigits ?? 2))) : "";

  return (
    <section className="wrap sec quote-response">
      <p className="eyebrow">{text.eyebrow}</p>
      <h1>{text.title}</h1>
      {!quote && !error && <p role="status">{text.loading}</p>}
      {error && <p className="notice err" role="alert">{error}</p>}
      {quote && (
        <div className="concierge-review">
          <p className="eyebrow">{quote.id} · {text.revision} {quote.revision}</p>
          <dl>
            <div><dt>{text.itinerary}</dt><dd>{quote.origin} → {quote.destination}{quote.roundTrip ? ` · ${text.return}` : ""}</dd></div>
            <div><dt>{text.date} / {text.time}</dt><dd>{quote.date}{quote.time ? ` · ${quote.time}` : ""}</dd></div>
            <div><dt>{text.passengers}</dt><dd>{quote.passengers}</dd></div>
            <div><dt>{text.quote}</dt><dd>{amount}</dd></div>
            <div><dt>{text.validUntil}</dt><dd><time dateTime={quote.expiresAt}>{new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : "en-US", { dateStyle: "long", timeStyle: "short" }).format(new Date(quote.expiresAt))}</time></dd></div>
          </dl>
          <h2>{text.terms}</h2>
          <p>{quote.terms}</p>
        </div>
      )}
      {(response === "approved" || (!response && quote?.status === "approved")) && <p role="status">{text.approved}</p>}
      {(response === "declined" || (!response && quote?.status === "declined")) && <p role="status">{text.declined}</p>}
      {quote?.bookingStatus === "confirmed" && <p role="status">{text.confirmed}</p>}
      {notificationPending && <p className="notice err" role="status">{text.dispatchPending}</p>}
      {quote && !complete && quote.status === "sent" && (
        <div className="concierge-actions">
          {/* Approving is a slide, so it cannot happen by a stray tap; Enter or Space on the knob also approves. Decline stays a button. */}
          <SlideToConfirm label={text.approve} name={uiText[locale].approveOffer} hint={uiText[locale].slideToApprove} busy={busy} busyLabel={text.sending} onConfirm={() => void decide("approve")} />
          <button className="concierge-back" type="button" onClick={() => void decide("decline")} disabled={busy}>{text.decline}</button>
        </div>
      )}
      {quote && !complete && quote.status !== "sent" && <p role="status">{text.notAvailable}</p>}
    </section>
  );
}
