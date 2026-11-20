import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { customerKeys, hasContactKey } from "@/lib/customer-keys";
import { customerDetail, customerFields, eraseCustomer } from "@/lib/customers";
import { getDatabase } from "@/lib/db";

// One customer: details (or an export file), editing, and erasing on request. Owners and dispatchers; only owners erase.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };
type Context = { params: Promise<{ id: string }> };

const idSchema = z.string().uuid();

export const GET = apiRoute("admin-customer-detail", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["dispatcher"]);
  if (isAdminResponse(authorization)) return authorization;
  const id = idSchema.safeParse((await params).id);
  if (!id.success) return NextResponse.json({ ok: false, error: "Customer not found." }, { status: 404, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const customer = await customerDetail(db, id.data);
  if (!customer) return NextResponse.json({ ok: false, error: "Customer not found." }, { status: 404, headers: privateHeaders });
  if (new URL(request.url).searchParams.get("format") === "export") {
    await db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'customer_exported', 'customer', ?, 'everything stored about this customer')").bind(authorization.email, id.data).run();
    return new NextResponse(JSON.stringify({ exportedAt: new Date().toISOString(), exportedBy: authorization.email, customer }, null, 2), {
      headers: { ...privateHeaders, "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="customer-${id.data}.json"` },
    });
  }
  return NextResponse.json({ ok: true, customer }, { headers: privateHeaders });
});

export const PATCH = apiRoute("admin-customer-update", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["dispatcher"]);
  if (isAdminResponse(authorization)) return authorization;
  const id = idSchema.safeParse((await params).id);
  const parsed = customerFields.safeParse(await request.json().catch(() => null));
  if (!id.success || !parsed.success) return NextResponse.json({ ok: false, error: "Check the customer's details." }, { status: 400, headers: privateHeaders });
  const keys = customerKeys(parsed.data.phone, parsed.data.email);
  if (!hasContactKey(keys)) return NextResponse.json({ ok: false, error: "Keep a valid phone number or email so this customer can be recognised again." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const clash = await db.prepare("SELECT id, full_name FROM customers WHERE id <> ? AND ((phone_key <> '' AND phone_key = ?) OR (email_key <> '' AND email_key = ?))").bind(id.data, keys.phoneKey, keys.emailKey).first<{ full_name: string }>();
  if (clash) return NextResponse.json({ ok: false, error: `This phone number or email already belongs to ${clash.full_name}.` }, { status: 409, headers: privateHeaders });
  if (parsed.data.companyId && !await db.prepare("SELECT 1 FROM companies WHERE id = ?").bind(parsed.data.companyId).first()) {
    return NextResponse.json({ ok: false, error: "That company no longer exists." }, { status: 400, headers: privateHeaders });
  }
  const result = await db.prepare(
    `UPDATE customers SET full_name = ?, phone = ?, email = ?, organization = ?, phone_key = ?, email_key = ?, notes = ?, tags = ?, company_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
  ).bind(parsed.data.fullName, parsed.data.phone, parsed.data.email, parsed.data.organization, keys.phoneKey, keys.emailKey, parsed.data.notes, parsed.data.tags, parsed.data.companyId, id.data).run();
  if (!result.meta.changes) return NextResponse.json({ ok: false, error: "Customer not found." }, { status: 404, headers: privateHeaders });
  await db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'customer_updated', 'customer', ?, 'details edited')").bind(authorization.email, id.data).run();
  return NextResponse.json({ ok: true }, { headers: privateHeaders });
});

export const DELETE = apiRoute("admin-customer-erase", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, []);
  if (isAdminResponse(authorization)) return authorization;
  if (authorization.role !== "owner") return NextResponse.json({ ok: false, error: "Only an owner can erase a customer." }, { status: 403, headers: privateHeaders });
  const id = idSchema.safeParse((await params).id);
  if (!id.success || new URL(request.url).searchParams.get("confirm") !== "erase") return NextResponse.json({ ok: false, error: "Confirm the erase." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const result = await eraseCustomer(db, id.data, authorization.email);
  if (!result.erased) return NextResponse.json({ ok: false, error: "Customer not found." }, { status: 404, headers: privateHeaders });
  return NextResponse.json({ ok: true, anonymizedRequests: result.anonymizedRequests, openRequests: result.openRequests }, { headers: privateHeaders });
});
