import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { getDatabase } from "@/lib/db";
import { findTemplate, mailPlaceholders, mailTemplates, unknownPlaceholders } from "@/lib/email-templates";
import { savedTemplates } from "@/lib/staff-mail";

// The wording of the emails staff send (owners only). A saved version wins over the built-in one; removing it brings the built-in back.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

export const GET = apiRoute("admin-mail-templates", async (request: Request) => {
  const authorization = await requireAdmin(request, ["owner"]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const saved = await savedTemplates(db);
  const items = mailTemplates.map((template) => ({
    key: template.key, kind: template.kind, label: template.label,
    mn: { subject: saved.get(`${template.key}:mn`)?.subject ?? template.subject.mn, body: saved.get(`${template.key}:mn`)?.body ?? template.body.mn, custom: saved.has(`${template.key}:mn`) },
    en: { subject: saved.get(`${template.key}:en`)?.subject ?? template.subject.en, body: saved.get(`${template.key}:en`)?.body ?? template.body.en, custom: saved.has(`${template.key}:en`) },
  }));
  return NextResponse.json({ ok: true, items, placeholders: mailPlaceholders }, { headers: privateHeaders });
});

const saveSchema = z.object({
  key: z.string().min(2).max(40),
  locale: z.enum(["mn", "en"]),
  subject: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(4000),
});

export const PUT = apiRoute("admin-mail-template-save", async (request: Request) => {
  const authorization = await requireAdmin(request, ["owner"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = saveSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !findTemplate(parsed.data.key)) return NextResponse.json({ ok: false, error: "Write a subject and a message." }, { status: 400, headers: privateHeaders });
  const { key, locale, subject, body } = parsed.data;
  const unknown = unknownPlaceholders(`${subject}\n${body}`);
  if (unknown.length > 0) return NextResponse.json({ ok: false, error: `Unknown ${unknown.map((word) => `{${word}}`).join(", ")}. Use only: ${mailPlaceholders.map((word) => `{${word}}`).join(", ")}.` }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  await db.batch([
    db.prepare(
      `INSERT INTO email_templates (key, locale, subject, body, updated_by) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (key, locale) DO UPDATE SET subject = EXCLUDED.subject, body = EXCLUDED.body, updated_by = EXCLUDED.updated_by, updated_at = CURRENT_TIMESTAMP`,
    ).bind(key, locale, subject, body, authorization.email),
    db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'email_template_saved', 'email_template', ?, ?)").bind(authorization.email, `${key}:${locale}`, subject.slice(0, 200)),
  ]);
  return NextResponse.json({ ok: true }, { headers: privateHeaders });
});

export const DELETE = apiRoute("admin-mail-template-reset", async (request: Request) => {
  const authorization = await requireAdmin(request, ["owner"]);
  if (isAdminResponse(authorization)) return authorization;
  const url = new URL(request.url);
  const key = url.searchParams.get("key") ?? "";
  const locale = url.searchParams.get("locale");
  if (!findTemplate(key) || (locale !== "mn" && locale !== "en")) return NextResponse.json({ ok: false, error: "Template not found." }, { status: 404, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  await db.batch([
    db.prepare("DELETE FROM email_templates WHERE key = ? AND locale = ?").bind(key, locale),
    db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'email_template_reset', 'email_template', ?, 'built-in wording restored')").bind(authorization.email, `${key}:${locale}`),
  ]);
  return NextResponse.json({ ok: true }, { headers: privateHeaders });
});
