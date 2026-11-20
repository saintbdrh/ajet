import { NextResponse } from "next/server";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { companyFields, companyNameTaken, listCompanies } from "@/lib/companies";
import { getDatabase } from "@/lib/db";

// Company accounts (owners and dispatchers): the list with contact and request counts, and adding one.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

export const GET = apiRoute("admin-companies-list", async (request: Request) => {
  const authorization = await requireAdmin(request, ["dispatcher"]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const items = await listCompanies(db, new URL(request.url).searchParams.get("q") ?? "");
  return NextResponse.json({ ok: true, items }, { headers: privateHeaders });
});

export const POST = apiRoute("admin-companies-create", async (request: Request) => {
  const authorization = await requireAdmin(request, ["dispatcher"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = companyFields.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Enter the company name." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  if (await companyNameTaken(db, parsed.data.name)) return NextResponse.json({ ok: false, error: "A company with this name already exists." }, { status: 409, headers: privateHeaders });
  const id = crypto.randomUUID();
  const f = parsed.data;
  await db.batch([
    db.prepare("INSERT INTO companies (id, name, register_number, phone, email, address, notes, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(id, f.name, f.registerNumber, f.phone, f.email, f.address, f.notes, authorization.email),
    db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'company_created', 'company', ?, ?)").bind(authorization.email, id, f.name),
  ]);
  return NextResponse.json({ ok: true, id }, { headers: privateHeaders });
});
