"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { Locale } from "@/lib/i18n";
import { uiText } from "@/lib/ui-text";

export type SubmitState = "idle" | "sending" | "sent";

/** A form's own state ("idle" | "sending" | "sent" | "ok" | "error") as the button's state. */
export const submitState = (state: string): SubmitState => (state === "sending" || state === "sent" ? state : "idle");

/**
 * A form's send button with the shared loading feedback (identity.css, "Motion"): while sending, the label fades out and a
 * spinner shows in its place; on success a check and "Sent" show for SUCCESS_HOLD_MS (lib/motion.ts). The label stays in the
 * layout (only its paint is hidden), so the button never changes size. At rest it renders exactly as the plain button did.
 * The button stays enabled while sending (focus is not lost): the form's submit handler ignores repeat submits.
 */
export default function SubmitButton({ state, locale, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & {
  state: SubmitState;
  locale: Locale;
  children: ReactNode;
}) {
  const ui = uiText[locale];
  const busy = state !== "idle";
  return (
    <button type="submit" {...rest} className={`${className ?? ""} ajet-submit`.trim()} data-state={state} aria-busy={state === "sending" || undefined} aria-disabled={busy || undefined}>
      {children}
      <span className="ajet-submit__spinner" aria-hidden="true" />
      <span className="ajet-submit__done" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        {ui.sent}
      </span>
      <span className="sr-only" role="status">{state === "sending" ? ui.sending : state === "sent" ? ui.sent : ""}</span>
    </button>
  );
}
