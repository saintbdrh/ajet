import { NextResponse } from "next/server";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { customerKeys, hasContactKey } from "@/lib/customer-keys";
import { customerFields, listCustomers, syncCustomers } from "@/lib/customers";
import { getDatabase } from "@/lib/db";

// Customers (owners and dispatchers only): the list with flight counts, and adding one by hand.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

export const GET = apiRoute("admin-customers-list", async (request: Request) => {
  const authorization = await requireAdmin(request, ["dispatcher"]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  // Requests that have no customer yet are matched or added first, so the list is always complete.
  const linked = await syncCustomers(db);
  const search = new URL(request.url).searchParams.get("q") ?? "";
  const items = await listCustomers(db, search);
  return NextResponse.json({ ok: true, items, linked }, { headers: privateHeaders });
});

export const POST = apiRoute("admin-customers-create", async (request: Request) => {
  const authorization = await requireAdmin(request, ["dispatcher"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = customerFields.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Enter a name and a phone number or an email." }, { status: 400, headers: privateHeaders });
  const keys = customerKeys(parsed.data.phone, parsed.data.email);
  if (!hasContactKey(keys)) return NextResponse.json({ ok: false, error: "Enter a valid phone number or email so this customer can be recognised again." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const clash = await db.prepare("SELECT id, full_name FROM customers WHERE (phone_key <> '' AND phone_key = ?) OR (email_key <> '' AND email_key = ?)").bind(keys.phoneKey, keys.emailKey).first<{ id: string; full_name: string }>();
  if (clash) return NextResponse.json({ ok: false, error: `This phone number or email already belongs to ${clash.full_name}.`, existingId: clash.id }, { status: 409, headers: privateHeaders });
  const id = crypto.randomUUID();
  await db.batch([
    db.prepare(
      `INSERT INTO customers (id, full_name, phone, email, organization, phone_key, email_key, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(id, parsed.data.fullName, parsed.data.phone, parsed.data.email, parsed.data.organization, keys.phoneKey, keys.emailKey, parsed.data.notes, authorization.email),
    db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'customer_created', 'customer', ?, 'added by hand')").bind(authorization.email, id),
  ]);
  return NextResponse.json({ ok: true, id }, { headers: privateHeaders });
});
