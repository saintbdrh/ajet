import { NextResponse } from "next/server";
import { z } from "zod";
import { apiRoute } from "@/lib/api-route";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { getDatabase } from "@/lib/db";
import { getSettings } from "@/lib/env";
import { staffEvents } from "@/lib/notification-templates";
import { normalizeMnPhone } from "@/lib/phone";

// Who is told about what (owners only). Recipients are never deleted from here, only switched off,
// so the history of who received which alert stays understandable.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

const recipientSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(1).max(80),
  phone: z.string().trim().max(30).default(""),
  email: z.string().trim().toLowerCase().max(254).default(""),
  locale: z.enum(["mn", "en"]),
  sms: z.boolean(),
  emailEnabled: z.boolean(),
  events: z.array(z.enum(staffEvents)).max(staffEvents.length),
  active: z.boolean(),
});

type RecipientRow = {
  id: number; name: string; phone: string; email: string; locale: "mn" | "en"; sms: number; email_enabled: number;
  events: string[]; active: number; updated_by: string; updated_at: string;
};

export const GET = apiRoute("admin-notifications-list", async (request: Request) => {
  const authorization = await requireAdmin(request, ["owner"]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const env = await getSettings();
  const [recipients, recent] = await Promise.all([
    db.prepare("SELECT id, name, phone, email, locale, sms, email_enabled, events, active, updated_by, updated_at FROM notification_recipients ORDER BY active DESC, name, id").all<RecipientRow>(),
    db.prepare(
      `SELECT id, quote_id, event, channel, recipient, status, attempts, max_attempts, last_error, created_at, sent_at
       FROM notification_outbox ORDER BY id DESC LIMIT 40`,
    ).all(),
  ]);
  const pending = await db.prepare("SELECT count(*)::int AS n FROM notification_outbox WHERE status = 'pending'").first<{ n: number }>();
  return NextResponse.json({
    ok: true,
    recipients: recipients.results.map((row) => ({
      id: row.id, name: row.name, phone: row.phone, email: row.email, locale: row.locale, sms: row.sms === 1,
      emailEnabled: row.email_enabled === 1, events: row.events, active: row.active === 1, updatedBy: row.updated_by, updatedAt: row.updated_at,
    })),
    recent: recent.results,
    pending: pending?.n ?? 0,
    channels: {
      // Whether each channel is set up on this server. Secrets are never sent to the browser.
      sms: env.SMS_PROVIDER === "mock" ? "mock" : env.SMS_PROVIDER === "operator" ? "operator" : "off",
      email: Boolean(env.RESEND_API_KEY && env.QUOTE_FROM_EMAIL),
      telegram: Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID),
      legacyEmails: (env.QUOTE_TO_EMAIL ?? "").split(",").map((address) => address.trim()).filter(Boolean).length,
    },
    events: staffEvents,
  }, { headers: privateHeaders });
});

export const PUT = apiRoute("admin-notifications-save", async (request: Request) => {
  const authorization = await requireAdmin(request, ["owner"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = recipientSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Enter a name, a phone number or an email, and choose the events." }, { status: 400, headers: privateHeaders });
  const data = parsed.data;

  // Phone numbers are stored as +976 and 8 digits, whatever way they were typed.
  let phone = "";
  if (data.phone) {
    const normalized = normalizeMnPhone(data.phone);
    if (!normalized) return NextResponse.json({ ok: false, error: "Use a Mongolian number: +976 and 8 digits, for example +976 9911 2233." }, { status: 400, headers: privateHeaders });
    phone = normalized;
  }
  if (data.email && !/^[^@\s]+@[^@\s]+$/.test(data.email)) return NextResponse.json({ ok: false, error: "Enter a valid email address." }, { status: 400, headers: privateHeaders });
  if (!phone && !data.email) return NextResponse.json({ ok: false, error: "Add a phone number or an email address." }, { status: 400, headers: privateHeaders });
  if (data.sms && !phone) return NextResponse.json({ ok: false, error: "SMS needs a phone number." }, { status: 400, headers: privateHeaders });
  if (data.emailEnabled && !data.email) return NextResponse.json({ ok: false, error: "Email needs an email address." }, { status: 400, headers: privateHeaders });
  if (data.active && !data.sms && !data.emailEnabled) return NextResponse.json({ ok: false, error: "Choose SMS, email or both, or switch this person off." }, { status: 400, headers: privateHeaders });

  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const values = [data.name, phone, data.email, data.locale, data.sms ? 1 : 0, data.emailEnabled ? 1 : 0, JSON.stringify([...new Set(data.events)]), data.active ? 1 : 0, authorization.email] as const;
  const saved = await db.transaction(async (tx) => {
    let id = data.id;
    if (id) {
      const updated = await tx.prepare(
        `UPDATE notification_recipients SET name = ?, phone = ?, email = ?, locale = ?, sms = ?, email_enabled = ?,
           events = ?::jsonb, active = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      ).bind(...values, id).run();
      if (updated.meta.changes === 0) return null;
    } else {
      const inserted = await tx.prepare(
        `INSERT INTO notification_recipients (name, phone, email, locale, sms, email_enabled, events, active, updated_by)
         VALUES (?, ?, ?, ?, ?, ?, ?::jsonb, ?, ?) RETURNING id`,
      ).bind(...values).first<{ id: number }>();
      id = inserted?.id;
    }
    await tx.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'notification_recipient_saved', 'notification_recipient', ?, ?)")
      .bind(authorization.email, String(id), `${data.active ? "active" : "off"}; sms=${data.sms}; email=${data.emailEnabled}; events=${data.events.join(",")}`).run();
    return id;
  });
  if (saved === null) return NextResponse.json({ ok: false, error: "This person no longer exists. Refresh the list." }, { status: 404, headers: privateHeaders });
  return NextResponse.json({ ok: true, id: saved }, { headers: privateHeaders });
});
