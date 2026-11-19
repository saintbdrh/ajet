// Emails staff write by hand from the admin: to the person behind a request, a customer or an applicant.
// The recipient is always read from the record on the server (never from the browser), the message goes out through the
// ordinary email adapter, and every attempt is kept in `staff_messages` so the history shows who wrote what and whether it left.
// Offer emails carry a private link and have their own path (`sendOfferEmail` in lib/notifications.ts); they never come through here.
import type { Database } from "@/lib/db";
import type { Settings } from "@/lib/env";
import type { Locale } from "@/lib/i18n";
import { findTemplate, renderTemplate, resolveTemplate, type MailKind, type MailVars } from "@/lib/email-templates";
import { channelAdapters, type ChannelAdapters } from "@/lib/notification-channels";

export type MailTarget = { kind: MailKind; refId: string; email: string; name: string; locale: Locale; vars: MailVars };
export type SavedTemplate = { key: string; locale: Locale; subject: string; body: string };
export type SentMessage = { id: string; locale: Locale; to_email: string; subject: string; body: string; sent_by: string; status: "sent" | "failed"; error: string; created_at: string };

const asLocale = (value: unknown): Locale => (value === "en" ? "en" : "mn");

/** The person a message goes to, with the values that fill the placeholders. Null when the record is missing. */
export async function mailTarget(db: Database, kind: MailKind, id: string): Promise<MailTarget | null> {
  if (kind === "quote") {
    const row = await db.prepare("SELECT id, locale, name, email, origin, destination, flight_date FROM quotes WHERE id = ?").bind(id)
      .first<{ id: string; locale: string; name: string; email: string; origin: string; destination: string; flight_date: string }>();
    return row ? { kind, refId: row.id, email: row.email.trim(), name: row.name, locale: asLocale(row.locale), vars: { name: row.name, reference: row.id, route: `${row.origin} – ${row.destination}`, date: row.flight_date } } : null;
  }
  if (kind === "customer") {
    const row = await db.prepare("SELECT id, full_name, email FROM customers WHERE id::text = ?").bind(id).first<{ id: string; full_name: string; email: string }>();
    if (!row) return null;
    const latest = await db.prepare("SELECT locale FROM quotes WHERE customer_id::text = ? ORDER BY created_at DESC LIMIT 1").bind(id).first<{ locale: string }>();
    return { kind, refId: row.id, email: row.email.trim(), name: row.full_name, locale: asLocale(latest?.locale), vars: { name: row.full_name } };
  }
  const row = await db.prepare("SELECT id, locale, full_name, email FROM career_interests WHERE id::text = ?").bind(id).first<{ id: string; locale: string; full_name: string; email: string }>();
  return row ? { kind, refId: row.id, email: row.email.trim(), name: row.full_name, locale: asLocale(row.locale), vars: { name: row.full_name } } : null;
}

/** Wording owners changed, keyed by "template:locale". */
export async function savedTemplates(db: Database): Promise<Map<string, SavedTemplate>> {
  const rows = await db.prepare("SELECT key, locale, subject, body FROM email_templates").all<{ key: string; locale: string; subject: string; body: string }>();
  return new Map(rows.results.map((row) => [`${row.key}:${row.locale}`, { key: row.key, locale: asLocale(row.locale), subject: row.subject, body: row.body }]));
}

/** A template ready to show in the form: saved or built-in wording for the language, with placeholders filled in. */
export function previewTemplate(saved: Map<string, SavedTemplate>, key: string, locale: Locale, vars: MailVars) {
  const template = findTemplate(key);
  if (!template) return null;
  const text = resolveTemplate(template, locale, saved.get(`${key}:${locale}`));
  return { subject: renderTemplate(text.subject, vars), body: renderTemplate(text.body, vars), custom: text.custom };
}

export async function staffMailHistory(db: Database, kind: MailKind, refId: string): Promise<SentMessage[]> {
  const rows = await db.prepare(
    "SELECT id::text AS id, locale, to_email, subject, body, sent_by, status, error, created_at FROM staff_messages WHERE kind = ? AND ref_id = ? ORDER BY created_at DESC, id LIMIT 50",
  ).bind(kind, refId).all<SentMessage>();
  return rows.results;
}

/**
 * Sends one message and records the outcome. The recipient comes from the record; a record with no email address cannot be written to.
 * A failure is stored (with a short reason) instead of thrown, so the person sees it in the history.
 */
export async function sendStaffMail(
  db: Database,
  env: Settings,
  message: { target: MailTarget; locale: Locale; subject: string; body: string; sentBy: string; replyTo?: string; /** false for messages that belong to no record (the welcome email): nothing is stored. */ log?: boolean },
  options: { adapters?: ChannelAdapters } = {},
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { target } = message;
  if (!target.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target.email)) return { ok: false, error: "This person has no email address." };
  const adapter = (options.adapters ?? channelAdapters()).email;
  if (!adapter.configured(env)) return { ok: false, error: "Email is not set up on the server yet." };
  const result = await adapter.send({ to: target.email, subject: message.subject, body: message.body, replyTo: message.replyTo }, env)
    .catch((error): { ok: false; error: string; retryable: boolean } => ({ ok: false, error: String(error), retryable: true }));
  if (message.log !== false) {
    await db.prepare(
      "INSERT INTO staff_messages (kind, ref_id, locale, to_email, subject, body, sent_by, status, error) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    ).bind(target.kind, target.refId, message.locale, target.email, message.subject, message.body, message.sentBy, result.ok ? "sent" : "failed", result.ok ? "" : result.error.slice(0, 300)).run();
  }
  if (!result.ok) {
    console.error(`[staff-mail] ${target.kind} ${target.refId} failed: ${result.error}`);
    return { ok: false, error: "The email could not be sent. It is saved in the history; try again in a moment." };
  }
  return { ok: true };
}

/** The welcome email a new admin gets, in their language. It names the person and says what to do next; it contains no password or link. */
export function welcomeEmail(locale: Locale, vars: { name: string; role: string; staff: string; siteUrl?: string }) {
  const where = vars.siteUrl ? `${vars.siteUrl.replace(/\/$/, "")}/admin` : "/admin";
  return locale === "mn"
    ? {
        subject: "AJet админд тавтай морил",
        body: `Сайн байна уу, ${vars.name}.\n\n${vars.staff} таныг AJet-ийн админд "${vars.role}" эрхээр нэмлээ.\n\nНэвтрэх хаяг: ${where}\nНэвтрэхдээ энэ имэйл хаягаа ашиглана. Хуудас нээгдэхэд имэйл рүү тань нэг удаагийн код ирнэ.\n\nХүндэтгэсэн,\nAJet`,
      }
    : {
        subject: "Welcome to the AJet admin",
        body: `Hello ${vars.name},\n\n${vars.staff} added you to the AJet admin with the role "${vars.role}".\n\nSign in at: ${where}\nUse this email address to sign in. When the page opens, a one-time code is sent to your inbox.\n\nKind regards,\nAJet`,
      };
}
