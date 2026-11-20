import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { companyFields, companyNameTaken, getCompany } from "@/lib/companies";
import { listCustomers } from "@/lib/customers";
import { getDatabase } from "@/lib/db";

// One company: details with its contacts, editing, and deleting (owners only; its contacts are kept and unlinked).
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };
type Context = { params: Promise<{ id: string }> };
const idSchema = z.string().uuid();
const notFound = () => NextResponse.json({ ok: false, error: "Company not found." }, { status: 404, headers: privateHeaders });
const noDatabase = () => NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });

export const GET = apiRoute("admin-company-detail", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["dispatcher"]);
  if (isAdminResponse(authorization)) return authorization;
  const id = idSchema.safeParse((await params).id);
  if (!id.success) return notFound();
  const db = await getDatabase();
  if (!db) return noDatabase();
  const company = await getCompany(db, id.data);
  if (!company) return notFound();
  const contacts = await listCustomers(db, { companyId: id.data });
  return NextResponse.json({ ok: true, company, contacts }, { headers: privateHeaders });
});

export const PATCH = apiRoute("admin-company-update", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["dispatcher"]);
  if (isAdminResponse(authorization)) return authorization;
  const id = idSchema.safeParse((await params).id);
  const parsed = companyFields.safeParse(await request.json().catch(() => null));
  if (!id.success || !parsed.success) return NextResponse.json({ ok: false, error: "Enter the company name." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return noDatabase();
  if (await companyNameTaken(db, parsed.data.name, id.data)) return NextResponse.json({ ok: false, error: "A company with this name already exists." }, { status: 409, headers: privateHeaders });
  const f = parsed.data;
  const result = await db.prepare(
    "UPDATE companies SET name = ?, register_number = ?, phone = ?, email = ?, address = ?, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
  ).bind(f.name, f.registerNumber, f.phone, f.email, f.address, f.notes, id.data).run();
  if (!result.meta.changes) return notFound();
  await db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'company_updated', 'company', ?, ?)").bind(authorization.email, id.data, f.name).run();
  return NextResponse.json({ ok: true }, { headers: privateHeaders });
});

export const DELETE = apiRoute("admin-company-delete", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, []);
  if (isAdminResponse(authorization)) return authorization;
  if (authorization.role !== "owner") return NextResponse.json({ ok: false, error: "Only an owner can delete a company." }, { status: 403, headers: privateHeaders });
  const id = idSchema.safeParse((await params).id);
  if (!id.success) return notFound();
  const db = await getDatabase();
  if (!db) return noDatabase();
  // Contacts are unlinked by the foreign key (ON DELETE SET NULL); they and their requests stay.
  const removed = await db.prepare("DELETE FROM companies WHERE id = ? RETURNING name").bind(id.data).first<{ name: string }>();
  if (!removed) return notFound();
  await db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'company_deleted', 'company', ?, ?)").bind(authorization.email, id.data, removed.name).run();
  return NextResponse.json({ ok: true }, { headers: privateHeaders });
});
