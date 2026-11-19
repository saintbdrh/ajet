import { NextResponse } from "next/server";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { getDatabase } from "@/lib/db";
import { auditStatement, listStaff, staffFields } from "@/lib/hr";

// Staff records (HR and owners): the list (current staff first, nearest licence expiry first) and adding a person.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

export const GET = apiRoute("admin-staff-list", async (request: Request) => {
  const authorization = await requireAdmin(request, ["hr"]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  return NextResponse.json({ ok: true, items: await listStaff(db) }, { headers: privateHeaders });
});

export const POST = apiRoute("admin-staff-create", async (request: Request) => {
  const authorization = await requireAdmin(request, ["hr"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = staffFields.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Enter a name, and check the dates (the end date cannot be before the start date)." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const d = parsed.data;
  const id = crypto.randomUUID();
  await db.batch([
    db.prepare(
      `INSERT INTO staff_members (id, full_name, role_title, phone, email, started_on, ended_on, licence_name, licence_expires_on, notes, created_by)
       VALUES (?, ?, ?, ?, ?, NULLIF(?, '')::date, NULLIF(?, '')::date, ?, NULLIF(?, '')::date, ?, ?)`,
    ).bind(id, d.fullName, d.roleTitle, d.phone, d.email, d.startedOn, d.endedOn, d.licenceName, d.licenceExpiresOn, d.notes, authorization.email),
    auditStatement(db, authorization.email, "staff_created", "staff", id, "staff member added"),
  ]);
  return NextResponse.json({ ok: true, id }, { headers: privateHeaders });
});
