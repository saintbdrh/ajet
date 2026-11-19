import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { getDatabase } from "@/lib/db";
import { applicationUpdate, auditStatement } from "@/lib/hr";

// One application: move it along (status) and keep notes, or erase it (and its CV) on the applicant's request.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };
type Context = { params: Promise<{ id: string }> };
const idSchema = z.string().uuid();

export const PATCH = apiRoute("admin-application-update", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["hr"]);
  if (isAdminResponse(authorization)) return authorization;
  const id = idSchema.safeParse((await params).id);
  const parsed = applicationUpdate.safeParse(await request.json().catch(() => null));
  if (!id.success || !parsed.success) return NextResponse.json({ ok: false, error: "Check the status and notes." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const before = await db.prepare("SELECT status FROM career_interests WHERE id = ?").bind(id.data).first<{ status: string }>();
  if (!before) return NextResponse.json({ ok: false, error: "Application not found." }, { status: 404, headers: privateHeaders });
  await db.batch([
    db.prepare("UPDATE career_interests SET status = ?, hr_notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(parsed.data.status, parsed.data.hrNotes, id.data),
    auditStatement(db, authorization.email, "application_updated", "application", id.data, before.status === parsed.data.status ? "notes edited" : `${before.status} -> ${parsed.data.status}`),
  ]);
  return NextResponse.json({ ok: true }, { headers: privateHeaders });
});

export const DELETE = apiRoute("admin-application-erase", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["hr"]);
  if (isAdminResponse(authorization)) return authorization;
  const id = idSchema.safeParse((await params).id);
  if (!id.success || new URL(request.url).searchParams.get("confirm") !== "erase") return NextResponse.json({ ok: false, error: "Confirm the erase." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const removed = await db.prepare("DELETE FROM career_interests WHERE id = ?").bind(id.data).run();
  if (!removed.meta.changes) return NextResponse.json({ ok: false, error: "Application not found." }, { status: 404, headers: privateHeaders });
  await db.prepare("DELETE FROM staff_messages WHERE kind = 'application' AND ref_id = ?").bind(id.data).run();
  // The CV goes with it (cascade). The log keeps no name or contact detail.
  await auditStatement(db, authorization.email, "application_erased", "application", id.data, "application and CV erased").run();
  return NextResponse.json({ ok: true }, { headers: privateHeaders });
});
