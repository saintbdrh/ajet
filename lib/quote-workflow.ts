// Every change to a request's status or its price revisions goes through this module.
//
// Rules it guarantees (tests/quote-flow.db.test.mjs exercises each one against Postgres):
//   - A status only changes along lib/quote-state.ts, and each change is written to the history.
//   - Each function runs in one transaction that first locks the request row, so a client clicking
//     the link and a dispatcher acting at the same moment are applied one after the other.
//   - A one-time link works once, only for the open revision, and only before it expires
//     (the database clock decides, inside the same transaction as the answer).
//
// API routes translate the returned `kind` into an HTTP response; no SQL for these tables lives there.
import type { Database } from "@/lib/db";
import { canReceiveQuote, canTransition, isQuoteStatus, type QuoteActor, type QuoteStatus } from "./quote-state";
import { DAY_CLOSE, DAY_OPEN, isDayString, lockAircraft, scheduleConflicts, ubInstant, type Conflict } from "@/lib/availability";
import { helicoptersNeeded } from "@/lib/flight-locations";

export type ServiceId = "charter" | "catering" | "photography" | "vehicle";

export async function hashToken(token: string): Promise<string> {
  const buffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Locks the request row for the rest of the transaction and returns its status. */
async function lockQuote(tx: Database, quoteId: string): Promise<QuoteStatus | null> {
  const row = await tx.prepare("SELECT status FROM quotes WHERE id = ? FOR UPDATE").bind(quoteId).first<{ status: string }>();
  return row && isQuoteStatus(row.status) ? row.status : null;
}

/** Moves a locked request to `to` and records it. Throws on a move the state machine does not allow. */
async function moveQuote(
  tx: Database,
  move: { id: string; from: QuoteStatus; to: QuoteStatus; by: QuoteActor; actor: string; note: string },
) {
  if (!canTransition(move.from, move.to, move.by)) {
    throw new Error(`Request ${move.id} cannot move from "${move.from}" to "${move.to}" by ${move.by}.`);
  }
  await tx.prepare("UPDATE quotes SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(move.to, move.id).run();
  await tx.prepare(
    "INSERT INTO quote_status_history (quote_id, from_status, to_status, actor, note) VALUES (?, ?, ?, ?, ?)",
  ).bind(move.id, move.from, move.to, move.actor, move.note).run();
}

/** Marks the open offer of a locked, quoted request as expired when its time has passed. */
async function expireOpenOffer(tx: Database, quoteId: string, status: QuoteStatus): Promise<boolean> {
  const expired = await tx.prepare(
    "UPDATE quote_revisions SET status = 'expired' WHERE quote_id = ? AND status = 'sent' AND expires_at <= CURRENT_TIMESTAMP",
  ).bind(quoteId).run();
  if (expired.meta.changes === 0) return false;
  if (status === "quoted") {
    await moveQuote(tx, { id: quoteId, from: "quoted", to: "expired", by: "system", actor: "system", note: "Quote expired." });
  }
  return true;
}

// ---------------------------------------------------------------------------
// Client: the one-time link
// ---------------------------------------------------------------------------

export type QuoteLinkView = {
  service: ServiceId; revision_id: string; quote_id: string; revision: number; amount_minor: number;
  currency: string; terms: string; expires_at: string; revision_status: string; locale: "mn" | "en";
  origin: string; destination: string; round_trip: number; flight_date: string; flight_time: string;
  passengers: number; quote_status: string;
};

const linkSelect = `SELECT r.id AS revision_id, r.quote_id, r.revision, r.amount_minor, r.currency,
    r.terms, r.expires_at, r.status AS revision_status, q.locale, q.origin, q.destination,
    q.round_trip, q.flight_date, q.flight_time, q.passengers, q.service, q.status AS quote_status
  FROM quote_revisions r JOIN quotes q ON q.id = r.quote_id`;

export type LinkLookup = { kind: "invalid" } | { kind: "expired" } | { kind: "found"; view: QuoteLinkView };

/** What the link shows. Also records the expiry the first time an expired link is opened. */
export async function viewQuoteByToken(db: Database, token: string): Promise<LinkLookup> {
  const tokenHash = await hashToken(token);
  return db.transaction(async (tx) => {
    const found = await tx.prepare("SELECT quote_id FROM quote_revisions WHERE approval_token_hash = ?").bind(tokenHash).first<{ quote_id: string }>();
    if (!found) return { kind: "invalid" } as const;
    const status = await lockQuote(tx, found.quote_id);
    if (!status) return { kind: "invalid" } as const;
    const own = await tx.prepare(
      "SELECT status, (expires_at <= CURRENT_TIMESTAMP) AS due FROM quote_revisions WHERE approval_token_hash = ? FOR UPDATE",
    ).bind(tokenHash).first<{ status: string; due: boolean }>();
    // An offer past its time is "expired" every time the link is opened, not only the first time.
    if (own?.status === "expired" || (own?.status === "sent" && own.due)) {
      if (own.status === "sent") await expireOpenOffer(tx, found.quote_id, status);
      return { kind: "expired" } as const;
    }
    const view = await tx.prepare(`${linkSelect} WHERE r.approval_token_hash = ?`).bind(tokenHash).first<QuoteLinkView>();
    return view ? ({ kind: "found", view } as const) : ({ kind: "invalid" } as const);
  });
}

export type DecisionOutcome =
  | { kind: "invalid" }
  | { kind: "expired" }
  /** Already answered, replaced by a newer revision, or the request is no longer open. */
  | { kind: "answered" }
  | { kind: "recorded"; quoteId: string; revision: number; status: "approved" | "declined" };

/** Records the client's answer. Exactly one call per open offer can succeed, however many arrive at once. */
export async function recordClientDecision(db: Database, token: string, action: "approve" | "decline"): Promise<DecisionOutcome> {
  const tokenHash = await hashToken(token);
  return db.transaction(async (tx) => {
    const found = await tx.prepare("SELECT quote_id FROM quote_revisions WHERE approval_token_hash = ?").bind(tokenHash).first<{ quote_id: string }>();
    if (!found) return { kind: "invalid" } as const;
    const status = await lockQuote(tx, found.quote_id);
    if (!status) return { kind: "invalid" } as const;
    const revision = await tx.prepare(
      "SELECT id, revision, status, (expires_at <= CURRENT_TIMESTAMP) AS due FROM quote_revisions WHERE approval_token_hash = ? FOR UPDATE",
    ).bind(tokenHash).first<{ id: string; revision: number; status: string; due: boolean }>();
    if (!revision) return { kind: "invalid" } as const;
    if (revision.status === "expired" || (revision.status === "sent" && revision.due)) {
      if (revision.status === "sent") await expireOpenOffer(tx, found.quote_id, status);
      return { kind: "expired" } as const;
    }
    if (revision.status !== "sent" || status !== "quoted") return { kind: "answered" } as const;

    const next = action === "approve" ? "approved" : "declined";
    await tx.prepare("UPDATE quote_revisions SET status = ?, responded_at = CURRENT_TIMESTAMP WHERE id = ?").bind(next, revision.id).run();
    await moveQuote(tx, {
      id: found.quote_id, from: "quoted", to: next, by: "client", actor: "client",
      note: `Client ${action}d quote revision ${revision.revision}.`,
    });
    return { kind: "recorded", quoteId: found.quote_id, revision: revision.revision, status: next } as const;
  });
}

// ---------------------------------------------------------------------------
// Dispatcher: price revisions
// ---------------------------------------------------------------------------

export type QuoteForOffer = {
  id: string; locale: "mn" | "en"; name: string; email: string; origin: string; destination: string;
  round_trip: number; flight_date: string; flight_time: string; passengers: number; service: ServiceId; status: string;
};

export type DraftOutcome =
  | { kind: "not_found" }
  | { kind: "no_email" }
  | { kind: "not_open"; status: QuoteStatus }
  | { kind: "created"; revisionId: string; revision: number; quote: QuoteForOffer };

/**
 * Step 1 of sending an offer: saves the price as a draft with the next revision number.
 * The request row is locked while the number is chosen, so two dispatchers cannot get the same one.
 */
export async function createRevisionDraft(db: Database, input: {
  quoteId: string; amountMinor: number; currency: string; terms: string; expiresAt: Date; tokenHash: string; actor: string;
}): Promise<DraftOutcome> {
  return db.transaction(async (tx) => {
    const status = await lockQuote(tx, input.quoteId);
    if (!status) return { kind: "not_found" } as const;
    const quote = await tx.prepare(
      "SELECT id, locale, name, email, origin, destination, round_trip, flight_date, flight_time, passengers, service, status FROM quotes WHERE id = ?",
    ).bind(input.quoteId).first<QuoteForOffer>();
    if (!quote) return { kind: "not_found" } as const;
    if (!quote.email) return { kind: "no_email" } as const;
    if (!canReceiveQuote(status)) return { kind: "not_open", status } as const;
    const previous = await tx.prepare("SELECT COALESCE(MAX(revision), 0) AS revision FROM quote_revisions WHERE quote_id = ?")
      .bind(input.quoteId).first<{ revision: number }>();
    const revision = (previous?.revision ?? 0) + 1;
    const revisionId = crypto.randomUUID();
    await tx.prepare(
      `INSERT INTO quote_revisions (id, quote_id, revision, amount_minor, currency, terms, expires_at, approval_token_hash, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?)`,
    ).bind(revisionId, input.quoteId, revision, input.amountMinor, input.currency, input.terms, input.expiresAt.toISOString(), input.tokenHash, input.actor).run();
    return { kind: "created", revisionId, revision, quote } as const;
  });
}

/** The offer could not be delivered: remove the draft nobody has seen, so its number is free again. */
export async function discardDraft(db: Database, revisionId: string): Promise<void> {
  await db.prepare("DELETE FROM quote_revisions WHERE id = ? AND status = 'draft'").bind(revisionId).run();
}

export type FinalizeOutcome = { kind: "sent" } | { kind: "request_changed"; status: QuoteStatus | null };

/**
 * Step 2, after the email was delivered: the draft becomes the one open offer.
 * If the request changed meanwhile (the client answered the previous offer, or it was closed), the
 * new revision is disabled instead, so the link in the email just sent cannot be used.
 */
export async function finalizeRevision(db: Database, input: { quoteId: string; revisionId: string; revision: number; actor: string }): Promise<FinalizeOutcome> {
  return db.transaction(async (tx) => {
    const status = await lockQuote(tx, input.quoteId);
    if (!status || !canReceiveQuote(status)) {
      await tx.prepare("UPDATE quote_revisions SET status = 'superseded' WHERE id = ? AND status = 'draft'").bind(input.revisionId).run();
      return { kind: "request_changed", status } as const;
    }
    await tx.prepare("UPDATE quote_revisions SET status = 'superseded' WHERE quote_id = ? AND status = 'sent'").bind(input.quoteId).run();
    const sent = await tx.prepare("UPDATE quote_revisions SET status = 'sent', sent_at = CURRENT_TIMESTAMP WHERE id = ? AND status = 'draft'").bind(input.revisionId).run();
    if (sent.meta.changes !== 1) throw new Error(`Quote revision ${input.revisionId} is no longer a draft.`);
    const note = `Quote revision ${input.revision} delivered by email.`;
    if (status === "in_review") {
      await moveQuote(tx, { id: input.quoteId, from: "in_review", to: "quoted", by: "dispatcher", actor: input.actor, note });
    } else {
      await tx.prepare("UPDATE quotes SET updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(input.quoteId).run();
      await tx.prepare(
        "INSERT INTO quote_status_history (quote_id, from_status, to_status, actor, note) VALUES (?, 'quoted', 'quoted', ?, ?)",
      ).bind(input.quoteId, input.actor, note).run();
    }
    await tx.prepare(
      "INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'quote_sent', 'quote', ?, ?)",
    ).bind(input.actor, input.quoteId, `revision=${input.revision}`).run();
    return { kind: "sent" } as const;
  });
}

// ---------------------------------------------------------------------------
// Dispatcher: review, confirm, close
// ---------------------------------------------------------------------------

export type DispatcherAction =
  | { action: "review"; id: string; note: string }
  | { action: "close"; id: string; note: string }
  | {
    action: "confirm"; id: string; note: string; aircraftId?: string;
    /** The second helicopter, for a group of 9 to 16 people (each helicopter seats 8). Ignored for smaller groups. */
    secondAircraftId?: string;
    /** The time the flight holds its helicopter (Ulaanbaatar time): from the flight day at startTime to endDate at endTime. */
    startTime?: string; endDate?: string; endTime?: string;
  };

export type QuoteForConfirmation = {
  id: string; status: string; passengers: number; locale: "mn" | "en"; name: string; email: string;
  origin: string; destination: string; round_trip: number; flight_date: string; flight_time: string; service: ServiceId;
};

export type ActionOutcome =
  | { kind: "not_found" }
  | { kind: "not_allowed"; from: QuoteStatus; to: QuoteStatus }
  | { kind: "aircraft_required" }
  | { kind: "aircraft_unsuitable" }
  | { kind: "second_aircraft_required" }
  | { kind: "schedule_invalid" }
  | { kind: "schedule_conflict"; conflicts: Conflict[] }
  | { kind: "applied"; status: QuoteStatus; quote: QuoteForConfirmation; aircraftId: string | null; secondAircraftId: string | null };

const actionTarget = { review: "in_review", close: "closed", confirm: "confirmed" } as const;

export async function applyDispatcherAction(db: Database, input: DispatcherAction, actor: string): Promise<ActionOutcome> {
  return db.transaction(async (tx) => {
    const status = await lockQuote(tx, input.id);
    if (!status) return { kind: "not_found" } as const;
    const quote = await tx.prepare(
      "SELECT id, status, passengers, locale, name, email, origin, destination, round_trip, flight_date, flight_time, service FROM quotes WHERE id = ?",
    ).bind(input.id).first<QuoteForConfirmation>();
    if (!quote) return { kind: "not_found" } as const;
    const target = actionTarget[input.action];
    if (!canTransition(status, target, "dispatcher")) return { kind: "not_allowed", from: status, to: target } as const;

    let aircraftId: string | null = null;
    let secondAircraftId: string | null = null;
    let booked: { from: string; until: string } | null = null;
    if (input.action === "confirm" && quote.service === "charter") {
      if (!input.aircraftId) return { kind: "aircraft_required" } as const;
      // One request takes one helicopter (8 seats); a group of 9 to 16 takes both, so the dispatcher names a second one.
      const usable = (id: string) => tx.prepare(
        "SELECT id, seats FROM aircraft WHERE id = ? AND is_published = 1 AND is_placeholder = 0 AND specifications_verified = 1",
      ).bind(id).first<{ id: string; seats: number | null }>();
      const aircraft = await usable(input.aircraftId);
      if (!aircraft) return { kind: "aircraft_unsuitable" } as const;
      aircraftId = aircraft.id;
      let seats = aircraft.seats ?? 0;
      if (helicoptersNeeded(quote.passengers) > 1) {
        if (!input.secondAircraftId || input.secondAircraftId === aircraftId) return { kind: "second_aircraft_required" } as const;
        const second = await usable(input.secondAircraftId);
        if (!second) return { kind: "aircraft_unsuitable" } as const;
        secondAircraftId = second.id;
        seats += second.seats ?? 0;
      }
      if (seats < quote.passengers) return { kind: "aircraft_unsuitable" } as const;
      // The flight holds its helicopter for the time the dispatcher set (default: the requested time, or the whole flying day).
      // One helicopter is never booked twice: the helicopter row is locked, then any overlap with another confirmed flight or a
      // block refuses the confirmation (lib/availability.ts).
      const time = (value: string | undefined) => (value && /^[0-9]{2}:[0-9]{2}$/.test(value) ? value : null);
      const startTime = time(input.startTime) ?? time(quote.flight_time) ?? DAY_OPEN;
      const endDate = input.endDate && isDayString(input.endDate) ? input.endDate : quote.flight_date;
      const endTime = time(input.endTime) ?? DAY_CLOSE;
      if (!isDayString(quote.flight_date)) return { kind: "schedule_invalid" } as const;
      booked = { from: ubInstant(quote.flight_date, startTime), until: ubInstant(endDate, endTime) };
      if (booked.until <= booked.from) return { kind: "schedule_invalid" } as const;
      // Lock in a fixed order so two confirmations taking both helicopters cannot wait on each other.
      const held = [aircraftId, secondAircraftId].filter((id): id is string => !!id).sort();
      for (const id of held) await lockAircraft(tx, id);
      const conflicts = (await Promise.all(held.map((id) => scheduleConflicts(tx, id, booked!.from, booked!.until, quote.id)))).flat();
      if (conflicts.length) return { kind: "schedule_conflict", conflicts } as const;
    }
    const note = input.note || (input.action === "review" ? "Dispatcher started review." : "");
    await moveQuote(tx, { id: input.id, from: status, to: target, by: "dispatcher", actor, note });
    if (input.action === "confirm") {
      await tx.prepare(
        "UPDATE quotes SET assigned_aircraft_id = ?, second_aircraft_id = ?, operational_approved_by = ?, operational_approved_at = CURRENT_TIMESTAMP, booked_from = ?, booked_until = ? WHERE id = ?",
      ).bind(aircraftId, secondAircraftId, actor, booked?.from ?? null, booked?.until ?? null, input.id).run();
    }
    await tx.prepare(
      "INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, ?, 'quote', ?, ?)",
    ).bind(actor, input.action === "confirm" ? "operational_confirmation" : `quote_${input.action}`, input.id,
      input.action === "confirm" ? `aircraft=${[aircraftId, secondAircraftId].filter(Boolean).join("+") || "none"}; ${note}` : note).run();
    return { kind: "applied", status: target, quote, aircraftId, secondAircraftId } as const;
  });
}

/** Marks every quoted request whose open offer has run out as expired. Returns how many changed. */
export async function expireDueQuotes(db: Database): Promise<number> {
  const due = await db.prepare(
    `SELECT DISTINCT q.id FROM quotes q JOIN quote_revisions r ON r.quote_id = q.id
     WHERE q.status = 'quoted' AND r.status = 'sent' AND r.expires_at <= CURRENT_TIMESTAMP`,
  ).all<{ id: string }>();
  let count = 0;
  for (const { id } of due.results) {
    const changed = await db.transaction(async (tx) => {
      const status = await lockQuote(tx, id);
      return status ? expireOpenOffer(tx, id, status) : false;
    });
    if (changed) count += 1;
  }
  return count;
}
