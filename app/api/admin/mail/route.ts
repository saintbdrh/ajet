import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { getDatabase, type Database } from "@/lib/db";
import { templatesFor, type MailKind } from "@/lib/email-templates";
import { getSettings } from "@/lib/env";
import { mailTarget, previewTemplate, savedTemplates, sendStaffMail, staffMailHistory } from "@/lib/staff-mail";

// Write an email to the person behind a request, a customer or an applicant. GET gives the form what it needs (who it goes to,
// every template in both languages with the placeholders filled in, and what was already sent); POST sends one message.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

const kindParam = z.enum(["quote", "customer", "application"]);
/** Requests and customers belong to the dispatchers, applications to HR; owners can do all of it. */
const roleFor = (kind: MailKind) => (kind === "application" ? "hr" : "dispatcher");
const denied = () => NextResponse.json({ ok: false, error: "This admin role cannot write to this person." }, { status: 403, headers: privateHeaders });

async function staffName(db: Database, email: string) {
  const profile = await db.prepare("SELECT full_name FROM admin_profiles WHERE email = ?").bind(email).first<{ full_name: string }>();
  return profile?.full_name.trim() || email;
}

export const GET = apiRoute("admin-mail-form", async (request: Request) => {
  const authorization = await requireAdmin(request, ["dispatcher", "hr"]);
  if (isAdminResponse(authorization)) return authorization;
  const url = new URL(request.url);
  const kind = kindParam.safeParse(url.searchParams.get("kind"));
  const id = url.searchParams.get("id") ?? "";
  if (!kind.success || !id || id.length > 80) return NextResponse.json({ ok: false, error: "Choose a request, customer or application." }, { status: 400, headers: privateHeaders });
  if (authorization.role !== "owner" && authorization.role !== roleFor(kind.data)) return denied();
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const target = await mailTarget(db, kind.data, id);
  if (!target) return NextResponse.json({ ok: false, error: "Record not found." }, { status: 404, headers: privateHeaders });
  const staff = await staffName(db, authorization.email);
  const saved = await savedTemplates(db);
  const vars = { ...target.vars, staff };
  const templates = templatesFor(kind.data).map((template) => ({
    key: template.key, label: template.label,
    mn: previewTemplate(saved, template.key, "mn", vars), en: previewTemplate(saved, template.key, "en", vars),
  }));
  return NextResponse.json({
    ok: true,
    to: { email: target.email, name: target.name, locale: target.locale },
    templates,
    history: await staffMailHistory(db, kind.data, target.refId),
  }, { headers: privateHeaders });
});

const sendSchema = z.object({
  kind: kindParam,
  id: z.string().min(1).max(80),
  locale: z.enum(["mn", "en"]),
  subject: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(4000),
});

export const POST = apiRoute("admin-mail-send", async (request: Request) => {
  const authorization = await requireAdmin(request, ["dispatcher", "hr"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = sendSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Write a subject and a message." }, { status: 400, headers: privateHeaders });
  const input = parsed.data;
  if (authorization.role !== "owner" && authorization.role !== roleFor(input.kind)) return denied();
  // Any {word} still in the text (a typo, or a value staff must fill in themselves, like the interview date) stops the send.
  const leftover = [...new Set([...`${input.subject}\n${input.body}`.matchAll(/\{(\w+)\}/g)].map((match) => match[1]))];
  if (leftover.length > 0) return NextResponse.json({ ok: false, error: `Replace ${leftover.map((word) => `{${word}}`).join(", ")} before sending.` }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const target = await mailTarget(db, input.kind, input.id);
  if (!target) return NextResponse.json({ ok: false, error: "Record not found." }, { status: 404, headers: privateHeaders });
  const result = await sendStaffMail(db, await getSettings(), { target, locale: input.locale, subject: input.subject, body: input.body, sentBy: authorization.email, replyTo: authorization.email });
  if (!result.ok) return NextResponse.json({ ok: false, error: result.error }, { status: 422, headers: privateHeaders });
  await db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'email_sent', ?, ?, ?)")
    .bind(authorization.email, input.kind, target.refId, `${input.locale}: ${input.subject}`.slice(0, 200)).run();
  return NextResponse.json({ ok: true, history: await staffMailHistory(db, input.kind, target.refId) }, { headers: privateHeaders });
});
