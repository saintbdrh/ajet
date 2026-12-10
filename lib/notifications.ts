// One entry point for every message the site sends. Call sites say what happened
// (`notifyStaff(db, env, "request_received", data)`); who is told, on which channel, in which
// language and with which text is decided here.
//
// Reliability (migration 0011, tests/notifications.db.test.mjs):
//   - Every message is first saved in notification_outbox, then sent. A failure is retried with a
//     growing delay; it never blocks or loses the request that caused it.
//   - Each message has an idempotency key built from the event, the request and the recipient, so
//     retrying a request or an event can never send the same SMS twice.
//   - An SMS that fails is also sent to the same person by email (once).
//   - Every attempt is logged with its outcome (notification_outbox, quote_notification_attempts).
import type { Database } from "@/lib/db";
import type { Settings } from "@/lib/env";
import { channelAdapters, type Channel, type ChannelAdapters, type SendResult } from "./notification-channels";
import {
  quoteEvents, smsTemplateDefaults, smsTemplateKeys, staffEmail, staffSms,
  type AlertData, type AlertLocale, type SmsTemplateKey, type SmsTemplates, type StaffEvent,
} from "./notification-templates";

export type { AlertData, StaffEvent } from "./notification-templates";

/** Seconds to wait before attempt 2, 3, 4, 5, 6. */
export const retryDelays = [30, 120, 600, 3600, 21600] as const;
const SMS_ATTEMPTS = 4;
const EMAIL_ATTEMPTS = 6;

type Fallback = { to: string; subject: string; body: string };
type NewMessage = {
  quoteId: string | null; event: string; audience: "staff" | "client"; channel: Channel; recipient: string;
  subject: string; body: string; key: string; maxAttempts: number; fallback?: Fallback | null;
};
type OutboxRow = {
  id: number; quote_id: string | null; event: string; channel: Channel; recipient: string; subject: string;
  body: string; idempotency_key: string; attempts: number; max_attempts: number; fallback: Fallback | null;
};

export type DeliverySummary = { sent: number; retrying: number; failed: number };
export type NotifyResult = DeliverySummary & {
  /** False when nobody is set up to receive this alert (no recipients and no legacy settings). */
  configured: boolean;
  queued: number;
};

const loggedEvents = new Set(["request_received", "quote_sent", "client_approved", "client_declined", "flight_confirmed"]);

async function enqueue(db: Database, messages: NewMessage[]): Promise<number[]> {
  const ids: number[] = [];
  for (const message of messages) {
    const row = await db.prepare(
      `INSERT INTO notification_outbox (quote_id, event, audience, channel, recipient, subject, body, idempotency_key, max_attempts, fallback)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?::jsonb)
       ON CONFLICT (idempotency_key) DO NOTHING RETURNING id`,
    ).bind(
      message.quoteId, message.event, message.audience, message.channel, message.recipient, message.subject,
      message.body, message.key, message.maxAttempts, message.fallback ? JSON.stringify(message.fallback) : null,
    ).first<{ id: number }>();
    // No row back means this exact message was already queued by an earlier attempt: not sent again.
    if (row) ids.push(row.id);
  }
  return ids;
}

/**
 * Sends queued messages that are due. Safe to call from several servers at once: each message is
 * claimed by one caller (row lock, SKIP LOCKED) before it is sent.
 * `ids` limits the run to messages just queued by the caller.
 */
export async function processOutbox(
  db: Database,
  env: Settings,
  options: { ids?: number[]; limit?: number; adapters?: ChannelAdapters } = {},
): Promise<DeliverySummary> {
  const adapters = options.adapters ?? channelAdapters();
  const summary: DeliverySummary = { sent: 0, retrying: 0, failed: 0 };
  let ids = options.ids;
  // A failed SMS queues an email; the loop picks it up in the same call.
  for (let round = 0; round < 3; round += 1) {
    if (ids && ids.length === 0) break;
    const claimed = await db.prepare(
      `UPDATE notification_outbox SET attempts = attempts + 1, locked_until = CURRENT_TIMESTAMP + INTERVAL '2 minutes'
       WHERE id IN (
         SELECT id FROM notification_outbox
         WHERE status = 'pending' AND (locked_until IS NULL OR locked_until < CURRENT_TIMESTAMP)
           AND ${ids ? "id = ANY(?::bigint[])" : "next_attempt_at <= CURRENT_TIMESTAMP"}
         ORDER BY id LIMIT ? FOR UPDATE SKIP LOCKED
       )
       RETURNING id, quote_id, event, channel, recipient, subject, body, idempotency_key, attempts, max_attempts, fallback`,
    ).bind(...(ids ? [`{${ids.join(",")}}`] : []), options.limit ?? 25).all<OutboxRow>();
    if (claimed.results.length === 0) break;

    const followUps: number[] = [];
    for (const row of claimed.results.sort((a, b) => a.id - b.id)) {
      const adapter = adapters[row.channel];
      let result: SendResult;
      if (!adapter.configured(env)) result = { ok: false, error: `${row.channel} is not configured.`, retryable: false };
      else {
        try {
          result = await adapter.send({ to: row.recipient, subject: row.subject, body: row.body }, env);
        } catch (error) {
          result = { ok: false, error: error instanceof Error ? error.message : String(error), retryable: true };
        }
      }

      if (result.ok) {
        summary.sent += 1;
        await db.prepare(
          "UPDATE notification_outbox SET status = 'sent', sent_at = CURRENT_TIMESTAMP, locked_until = NULL, last_error = '', provider_message_id = ? WHERE id = ?",
        ).bind(result.providerId ?? null, row.id).run();
      } else {
        const retry = result.retryable && row.attempts < row.max_attempts;
        if (retry) summary.retrying += 1; else summary.failed += 1;
        const delay = retryDelays[Math.min(row.attempts - 1, retryDelays.length - 1)];
        await db.prepare(
          `UPDATE notification_outbox SET status = ?, locked_until = NULL, last_error = ?,
             next_attempt_at = CURRENT_TIMESTAMP + (? * INTERVAL '1 second') WHERE id = ?`,
        ).bind(retry ? "pending" : "failed", result.error.slice(0, 500), delay, row.id).run();
        console.error(`[notification] ${row.channel} for ${row.event} ${row.quote_id ?? ""} failed (attempt ${row.attempts}/${row.max_attempts}): ${result.error}`);
        if (row.fallback && row.channel !== "email") {
          followUps.push(...await enqueue(db, [{
            quoteId: row.quote_id, event: row.event, audience: "staff", channel: "email", recipient: row.fallback.to,
            subject: row.fallback.subject, body: row.fallback.body, key: `${row.idempotency_key}|email-fallback`, maxAttempts: EMAIL_ATTEMPTS,
          }]));
        }
      }
      if (row.quote_id && loggedEvents.has(row.event)) {
        await db.prepare("INSERT INTO quote_notification_attempts (quote_id, event, channel, succeeded) VALUES (?, ?, ?, ?)")
          .bind(row.quote_id, row.event, row.channel, result.ok ? 1 : 0).run();
      }
    }
    if (!ids && followUps.length === 0) break;
    ids = followUps;
  }
  return summary;
}

/** SMS texts as edited on the admin Text screen, otherwise the built-in ones. */
export async function loadSmsTemplates(db: Database): Promise<SmsTemplates> {
  const keys = Object.values(smsTemplateKeys);
  const rows = await db.prepare(
    `SELECT locale, key, value FROM site_copy WHERE key IN (${keys.map(() => "?").join(", ")})`,
  ).bind(...keys).all<{ locale: AlertLocale; key: SmsTemplateKey; value: string }>();
  const templates = structuredClone(smsTemplateDefaults);
  for (const row of rows.results) {
    if (row.value.trim() && templates[row.key] && (row.locale === "mn" || row.locale === "en")) templates[row.key][row.locale] = row.value;
  }
  return templates;
}

type Recipient = { id: number; phone: string; email: string; locale: AlertLocale; sms: number; email_enabled: number };

/**
 * Tells the team that something happened to a request.
 * Recipients come from the admin (Notifications screen). Until someone is added there, alerts go to
 * QUOTE_TO_EMAIL as before. Telegram, while its settings exist, keeps receiving every alert.
 */
export async function notifyStaff(
  db: Database,
  env: Settings,
  event: StaffEvent,
  data: AlertData,
  options: { adapters?: ChannelAdapters } = {},
): Promise<NotifyResult> {
  const adapters = options.adapters ?? channelAdapters();
  const keyBase = `${event}:${data.quoteId}:${data.revision ?? 0}`;
  // Merch orders and enquiries have their own ids, not a quotes.id, so their outbox rows link to no request.
  const quoteRef = quoteEvents.includes(event) ? data.quoteId : null;
  const legacyEmails = (env.QUOTE_TO_EMAIL ?? "").split(",").map((address) => address.trim()).filter(Boolean);
  const emailReady = adapters.email.configured(env);
  const smsReady = adapters.sms.configured(env);
  const messages: NewMessage[] = [];

  const recipients = await db.prepare(
    "SELECT id, phone, email, locale, sms, email_enabled FROM notification_recipients WHERE active = 1 AND events @> ?::jsonb ORDER BY id",
  ).bind(JSON.stringify([event])).all<Recipient>();
  const templates = recipients.results.some((recipient) => recipient.sms === 1) ? await loadSmsTemplates(db) : smsTemplateDefaults;
  for (const recipient of recipients.results) {
    const email = staffEmail(event, recipient.locale, data);
    const emailTo = recipient.email || legacyEmails.join(",");
    if (recipient.sms === 1 && recipient.phone && smsReady) {
      messages.push({
        quoteId: quoteRef, event, audience: "staff", channel: "sms", recipient: recipient.phone, subject: "",
        body: staffSms(event, recipient.locale, data, templates), key: `${keyBase}:sms:${recipient.phone}`, maxAttempts: SMS_ATTEMPTS,
        fallback: emailReady && emailTo ? { to: emailTo, ...email } : null,
      });
    }
    // Email when asked for, and also when SMS was asked for but is not available yet.
    const wantsEmail = recipient.email_enabled === 1 || (recipient.sms === 1 && !smsReady);
    if (wantsEmail && recipient.email && emailReady) {
      messages.push({
        quoteId: quoteRef, event, audience: "staff", channel: "email", recipient: recipient.email,
        subject: email.subject, body: email.body, key: `${keyBase}:email:${recipient.email}`, maxAttempts: EMAIL_ATTEMPTS,
      });
    }
  }
  // Nobody reachable from the admin list: the previous behaviour, so an alert is never silently dropped.
  if (messages.length === 0 && emailReady) {
    const email = staffEmail(event, "en", data);
    for (const address of legacyEmails) {
      messages.push({
        quoteId: quoteRef, event, audience: "staff", channel: "email", recipient: address,
        subject: email.subject, body: email.body, key: `${keyBase}:email:${address}`, maxAttempts: EMAIL_ATTEMPTS,
      });
    }
  }
  // Not investor enquiries: they are confidential, and the Telegram chat may be shared more widely than the people ticked for them.
  if (adapters.telegram.configured(env) && env.TELEGRAM_CHAT_ID && event !== "investor_inquiry_received") {
    messages.push({
      quoteId: quoteRef, event, audience: "staff", channel: "telegram", recipient: env.TELEGRAM_CHAT_ID,
      subject: "", body: staffEmail(event, "en", data).body, key: `${keyBase}:telegram:${env.TELEGRAM_CHAT_ID}`, maxAttempts: EMAIL_ATTEMPTS,
    });
  }

  if (messages.length === 0) return { configured: false, queued: 0, sent: 0, retrying: 0, failed: 0 };
  const ids = await enqueue(db, messages);
  const summary = await processOutbox(db, env, { ids, adapters });
  return { configured: true, queued: ids.length, ...summary };
}

/** A message to the client that can safely wait in the queue (no private link in it). */
export async function notifyClient(
  db: Database,
  env: Settings,
  message: { event: "flight_confirmed"; quoteId: string; to: string; subject: string; body: string },
  options: { adapters?: ChannelAdapters } = {},
): Promise<NotifyResult> {
  const adapters = options.adapters ?? channelAdapters();
  if (!message.to || !adapters.email.configured(env)) return { configured: false, queued: 0, sent: 0, retrying: 0, failed: 0 };
  const ids = await enqueue(db, [{
    quoteId: message.quoteId, event: message.event, audience: "client", channel: "email", recipient: message.to,
    subject: message.subject, body: message.body, key: `${message.event}:${message.quoteId}:client:${message.to}`, maxAttempts: EMAIL_ATTEMPTS,
  }]);
  return { configured: true, queued: ids.length, ...await processOutbox(db, env, { ids, adapters }) };
}

/**
 * The offer email carries the private approval link, so its text is never stored or queued: it is
 * sent once, now, and only the outcome is logged. If it fails the dispatcher sends the offer again.
 */
export async function sendOfferEmail(
  db: Database,
  env: Settings,
  message: { quoteId: string; to: string; subject: string; body: string },
  options: { adapters?: ChannelAdapters } = {},
): Promise<SendResult> {
  const adapter = (options.adapters ?? channelAdapters()).email;
  const result = adapter.configured(env)
    ? await adapter.send({ to: message.to, subject: message.subject, body: message.body }, env).catch((error): SendResult => ({ ok: false, error: String(error), retryable: true }))
    : ({ ok: false, error: "Email is not configured.", retryable: false } as const);
  await db.prepare("INSERT INTO quote_notification_attempts (quote_id, event, channel, succeeded) VALUES (?, 'quote_sent', 'email', ?)")
    .bind(message.quoteId, result.ok ? 1 : 0).run();
  if (!result.ok) console.error(`[notification] Offer email for ${message.quoteId} failed: ${result.error}`);
  return result;
}
