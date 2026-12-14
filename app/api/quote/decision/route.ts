import { NextResponse } from "next/server";
import { z } from "zod";
import { apiRoute } from "@/lib/api-route";
import { getSettings } from "@/lib/env";
import { getDatabase } from "@/lib/db";
import { notifyStaff } from "@/lib/notifications";
import { clientIp, rateLimited } from "@/lib/rate-limit";
import { recordClientDecision, viewQuoteByToken, type QuoteLinkView } from "@/lib/quote-workflow";

export const runtime = "nodejs";

const tokenSchema = z.string().regex(/^[0-9a-f-]{72}$/i);
const actionSchema = z.object({
  token: tokenSchema,
  action: z.enum(["view", "approve", "decline"]),
});
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0", "Referrer-Policy": "no-referrer" };
const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: privateHeaders });

function quoteResponse(row: QuoteLinkView) {
  return {
    ok: true,
    quote: {
      id: row.quote_id,
      service: row.service,
      locale: row.locale,
      origin: row.origin,
      destination: row.destination,
      roundTrip: row.round_trip === 1,
      date: row.flight_date,
      time: row.flight_time,
      passengers: row.passengers,
      revision: row.revision,
      amountMinor: row.amount_minor,
      currency: row.currency,
      terms: row.terms,
      expiresAt: row.expires_at,
      status: row.revision_status,
      bookingStatus: row.quote_status,
    },
  };
}

export const POST = apiRoute("quote-decision", async (request: Request) => {
  // Tokens cannot be guessed (72 hex characters); the limit keeps scripted traffic off the database. The offer page
  // shows its "try again later" text for "unavailable".
  if (await rateLimited(await getDatabase().catch(() => null), "quote-decision", clientIp(request, await getSettings()), 30, 600)) {
    return reply({ ok: false, code: "unavailable" }, 429);
  }
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return reply({ ok: false, code: "invalid" }, 400);
  }
  const parsed = actionSchema.safeParse(raw);
  if (!parsed.success) return reply({ ok: false, code: "invalid" }, 400);
  const db = await getDatabase();
  if (!db) return reply({ ok: false, code: "unavailable" }, 503);

  if (parsed.data.action === "view") {
    const lookup = await viewQuoteByToken(db, parsed.data.token);
    if (lookup.kind === "invalid") return reply({ ok: false, code: "invalid" }, 404);
    if (lookup.kind === "expired") return reply({ ok: false, code: "expired" }, 410);
    return reply(quoteResponse(lookup.view));
  }

  const outcome = await recordClientDecision(db, parsed.data.token, parsed.data.action);
  if (outcome.kind === "invalid") return reply({ ok: false, code: "invalid" }, 404);
  if (outcome.kind === "expired") return reply({ ok: false, code: "expired" }, 410);
  if (outcome.kind === "answered") return reply({ ok: false, code: "answered" }, 409);

  // The answer is saved. Telling the team is queued with retry and can never undo it.
  let notificationPending = true;
  try {
    const result = await notifyStaff(db, await getSettings(), outcome.status === "approved" ? "client_approved" : "client_declined", {
      quoteId: outcome.quoteId, revision: outcome.revision,
    });
    notificationPending = result.sent === 0;
  } catch (error) {
    console.error(`[quote] Could not queue the team alert for ${outcome.quoteId}.`, error);
  }
  return reply({ ok: true, status: outcome.status, bookingStatus: outcome.status, notificationPending });
});
