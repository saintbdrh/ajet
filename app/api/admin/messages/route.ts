import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { getDatabase } from "@/lib/db";
import { getSettings } from "@/lib/env";
import { processOutbox } from "@/lib/notifications";

// The messages the site sent (owners only): automatic alerts and client notifications from the outbox, and the emails staff
// wrote by hand. A failed automatic message can be tried again. Offer emails are never stored, so they are not listed.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

type Row = {
  source: "auto" | "staff"; id: string; at: string; channel: string; recipient: string; subject: string; status: string;
  attempts: number; error: string; about: string; by: string;
};

export const GET = apiRoute("admin-messages", async (request: Request) => {
  const authorization = await requireAdmin(request, ["owner"]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const status = new URL(request.url).searchParams.get("status");
  const failedOnly = status === "failed";
  const [auto, staff] = await Promise.all([
    db.prepare(
      `SELECT 'auto' AS source, id::text AS id, created_at AS at, channel, recipient, subject, status, attempts, last_error AS error,
              coalesce(quote_id, '') || CASE WHEN event <> '' THEN ' · ' || event ELSE '' END AS about, audience AS by
       FROM notification_outbox ${failedOnly ? "WHERE status = 'failed'" : ""} ORDER BY created_at DESC, id DESC LIMIT 150`,
    ).all<Row>(),
    db.prepare(
      `SELECT 'staff' AS source, id::text AS id, created_at AS at, 'email' AS channel, to_email AS recipient, subject, status, 1 AS attempts, error,
              kind || ' · ' || ref_id AS about, sent_by AS by
       FROM staff_messages ${failedOnly ? "WHERE status = 'failed'" : ""} ORDER BY created_at DESC LIMIT 150`,
    ).all<Row>(),
  ]);
  const items = [...auto.results, ...staff.results].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 200);
  return NextResponse.json({ ok: true, items }, { headers: privateHeaders });
});

const retrySchema = z.object({ id: z.coerce.number().int().positive() });

export const POST = apiRoute("admin-message-retry", async (request: Request) => {
  const authorization = await requireAdmin(request, ["owner"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = retrySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Choose a message." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const reset = await db.prepare(
    "UPDATE notification_outbox SET status = 'pending', attempts = 0, next_attempt_at = CURRENT_TIMESTAMP, locked_until = NULL WHERE id = ? AND status = 'failed'",
  ).bind(parsed.data.id).run();
  if (!reset.meta.changes) return NextResponse.json({ ok: false, error: "Only a failed message can be tried again." }, { status: 409, headers: privateHeaders });
  await db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'message_retried', 'notification', ?, '')").bind(authorization.email, String(parsed.data.id)).run();
  const summary = await processOutbox(db, await getSettings(), { ids: [parsed.data.id] });
  return NextResponse.json({ ok: true, ...summary }, { headers: privateHeaders });
});
