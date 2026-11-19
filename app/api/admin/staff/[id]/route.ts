import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { getDatabase } from "@/lib/db";
import { auditStatement, staffFields } from "@/lib/hr";

// One staff member: edit (an end date marks someone who has left) or erase on request.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };
type Context = { params: Promise<{ id: string }> };
const idSchema = z.string().uuid();

export const PATCH = apiRoute("admin-staff-update", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["hr"]);
  if (isAdminResponse(authorization)) return authorization;
  const id = idSchema.safeParse((await params).id);
  const parsed = staffFields.safeParse(await request.json().catch(() => null));
  if (!id.success || !parsed.success) return NextResponse.json({ ok: false, error: "Check the details and dates." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const d = parsed.data;
  const result = await db.prepare(
    `UPDATE staff_members SET full_name = ?, role_title = ?, phone = ?, email = ?, started_on = NULLIF(?, '')::date, ended_on = NULLIF(?, '')::date,
       licence_name = ?, licence_expires_on = NULLIF(?, '')::date, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
  ).bind(d.fullName, d.roleTitle, d.phone, d.email, d.startedOn, d.endedOn, d.licenceName, d.licenceExpiresOn, d.notes, id.data).run();
  if (!result.meta.changes) return NextResponse.json({ ok: false, error: "Staff member not found." }, { status: 404, headers: privateHeaders });
  await auditStatement(db, authorization.email, "staff_updated", "staff", id.data, "details edited").run();
  return NextResponse.json({ ok: true }, { headers: privateHeaders });
});

export const DELETE = apiRoute("admin-staff-erase", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["hr"]);
  if (isAdminResponse(authorization)) return authorization;
  const id = idSchema.safeParse((await params).id);
  if (!id.success || new URL(request.url).searchParams.get("confirm") !== "erase") return NextResponse.json({ ok: false, error: "Confirm the erase." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const removed = await db.prepare("DELETE FROM staff_members WHERE id = ?").bind(id.data).run();
  if (!removed.meta.changes) return NextResponse.json({ ok: false, error: "Staff member not found." }, { status: 404, headers: privateHeaders });
  await auditStatement(db, authorization.email, "staff_erased", "staff", id.data, "staff record erased").run();
  return NextResponse.json({ ok: true }, { headers: privateHeaders });
});
