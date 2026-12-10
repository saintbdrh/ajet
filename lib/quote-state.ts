// The request lifecycle as one explicit state machine.
//
// This table is the single source of truth in code. The same pairs are stored in the database
// (quote_status_transitions, migration 0010) where a trigger refuses any other status change, so a
// bug or a manual query cannot move a request somewhere the workflow does not allow.
// tests/quote-state.test.mjs fails if the two ever differ.
//
// Dependency-free on purpose: it is imported by API routes, the workflow module and tests.

export const quoteStatuses = [
  "requested", "in_review", "quoted", "approved", "declined", "expired", "confirmed", "completed", "closed",
] as const;
export type QuoteStatus = (typeof quoteStatuses)[number];

/** Who may cause a change: the client (one-time link), a dispatcher (admin), or the system (expiry). */
export type QuoteActor = "client" | "dispatcher" | "system";

export const quoteTransitions: Record<QuoteStatus, Partial<Record<QuoteStatus, readonly QuoteActor[]>>> = {
  requested: { in_review: ["dispatcher"], closed: ["dispatcher"] },
  in_review: { quoted: ["dispatcher"], closed: ["dispatcher"] },
  // Sending another revision keeps the request "quoted"; that is not a status change.
  quoted: { approved: ["client"], declined: ["client"], expired: ["system"], closed: ["dispatcher"] },
  approved: { confirmed: ["dispatcher"], closed: ["dispatcher"] },
  declined: { closed: ["dispatcher"] },
  expired: { closed: ["dispatcher"] },
  // A confirmed booking is flown (completed) or cancelled (closed); cancelling frees its helicopter time (lib/availability.ts).
  confirmed: { completed: ["dispatcher"], closed: ["dispatcher"] },
  completed: {},
  closed: {},
};

export const isQuoteStatus = (value: unknown): value is QuoteStatus =>
  typeof value === "string" && (quoteStatuses as readonly string[]).includes(value);

export function canTransition(from: QuoteStatus, to: QuoteStatus, actor: QuoteActor): boolean {
  return quoteTransitions[from][to]?.includes(actor) ?? false;
}

/** Statuses a request can move to from `from`, optionally only those `actor` may cause. */
export function nextStatuses(from: QuoteStatus, actor?: QuoteActor): QuoteStatus[] {
  return (Object.entries(quoteTransitions[from]) as Array<[QuoteStatus, readonly QuoteActor[]]>)
    .filter(([, actors]) => !actor || actors.includes(actor))
    .map(([status]) => status);
}

/** A dispatcher can send a price (a new revision) only while reviewing or while an offer is open. */
export const canReceiveQuote = (status: QuoteStatus): boolean => status === "in_review" || status === "quoted";

/** Every allowed (from, to) pair, in the shape stored in quote_status_transitions. */
export function transitionPairs(): Array<[QuoteStatus, QuoteStatus]> {
  return quoteStatuses.flatMap((from) => nextStatuses(from).map((to) => [from, to] as [QuoteStatus, QuoteStatus]));
}

export const revisionStatuses = ["draft", "sent", "approved", "declined", "expired", "superseded"] as const;
export type RevisionStatus = (typeof revisionStatuses)[number];
