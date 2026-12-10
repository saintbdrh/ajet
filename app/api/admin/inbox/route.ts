import { NextResponse } from "next/server";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { getDatabase } from "@/lib/db";
import { inboxUpdate, type InboxInquiry, type InboxOrder } from "@/lib/inbox-types";

// Orders & enquiries (dispatchers and owners): Merch shop order requests and Work With Us enquiries, newest first, and a status
// and staff note for each. Investor enquiries are confidential business correspondence, so only owners see or change them
// (migration 0022). Every change is written to the audit log with the status and note before and after.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };
const LIMIT = 300;

type OrderRow = {
  id: string; created_at: string; updated_at: string; updated_by: string; locale: "mn" | "en"; status: InboxOrder["status"];
  name: string; phone: string; email: string; address: string; note: string; staff_note: string;
  items: InboxOrder["items"] | string; total_minor: number | null; currency: string;
};
type InquiryRow = {
  id: string; created_at: string; updated_at: string; updated_by: string; locale: "mn" | "en"; status: InboxInquiry["status"];
  kind: InboxInquiry["kind"]; name: string; organization: string; email: string; phone: string; interest: string; message: string; staff_note: string;
};

const order = (row: OrderRow): InboxOrder => ({
  id: row.id, createdAt: row.created_at, updatedAt: row.updated_at, updatedBy: row.updated_by, locale: row.locale, status: row.status,
  name: row.name, phone: row.phone, email: row.email, address: row.address, note: row.note, staffNote: row.staff_note,
  items: typeof row.items === "string" ? JSON.parse(row.items) as InboxOrder["items"] : row.items, totalMinor: row.total_minor, currency: row.currency,
});
const inquiry = (row: InquiryRow): InboxInquiry => ({
  id: row.id, createdAt: row.created_at, updatedAt: row.updated_at, updatedBy: row.updated_by, locale: row.locale, status: row.status,
  kind: row.kind, name: row.name, organization: row.organization, email: row.email, phone: row.phone, interest: row.interest,
  message: row.message, staffNote: row.staff_note,
});

const ORDER_COLUMNS = "id, created_at, updated_at, updated_by, locale, status, name, phone, email, address, note, staff_note, items, total_minor, currency";
const INQUIRY_COLUMNS = "id, created_at, updated_at, updated_by, locale, status, kind, name, organization, email, phone, interest, message, staff_note";

export const GET = apiRoute("admin-inbox-list", async (request: Request) => {
  const authorization = await requireAdmin(request, ["dispatcher"]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const owner = authorization.role === "owner";
  const [orders, inquiries] = await Promise.all([
    db.prepare(`SELECT ${ORDER_COLUMNS} FROM shop_orders ORDER BY created_at DESC LIMIT ${LIMIT}`).all<OrderRow>(),
    db.prepare(`SELECT ${INQUIRY_COLUMNS} FROM business_inquiries WHERE (? = 1 OR kind = 'partner') ORDER BY created_at DESC LIMIT ${LIMIT}`)
      .bind(owner ? 1 : 0).all<InquiryRow>(),
  ]);
  return NextResponse.json({ ok: true, owner, orders: orders.results.map(order), inquiries: inquiries.results.map(inquiry) }, { headers: privateHeaders });
});

export const PATCH = apiRoute("admin-inbox-update", async (request: Request) => {
  const authorization = await requireAdmin(request, ["dispatcher"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = inboxUpdate.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Check the status and note." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const change = parsed.data;
  const owner = authorization.role === "owner";

  const result = await db.transaction(async (tx) => {
    if (change.kind === "order") {
      const before = await tx.prepare(`SELECT ${ORDER_COLUMNS} FROM shop_orders WHERE id = ? FOR UPDATE`).bind(change.id).first<OrderRow>();
      if (!before) return null;
      const after = await tx.prepare(
        `UPDATE shop_orders SET status = ?, staff_note = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? RETURNING ${ORDER_COLUMNS}`,
      ).bind(change.status, change.staffNote, authorization.email, change.id).first<OrderRow>();
      await tx.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'shop_order_updated', 'shop_order', ?, ?)")
        .bind(authorization.email, change.id, JSON.stringify({ before: { status: before.status, staffNote: before.staff_note }, after: { status: change.status, staffNote: change.staffNote } })).run();
      return after ? { order: order(after) } : null;
    }
    const before = await tx.prepare(`SELECT ${INQUIRY_COLUMNS} FROM business_inquiries WHERE id = ? FOR UPDATE`).bind(change.id).first<InquiryRow>();
    // An investor enquiry is answered as if it did not exist for anyone but an owner.
    if (!before || (before.kind === "investor" && !owner)) return null;
    const after = await tx.prepare(
      `UPDATE business_inquiries SET status = ?, staff_note = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? RETURNING ${INQUIRY_COLUMNS}`,
    ).bind(change.status, change.staffNote, authorization.email, change.id).first<InquiryRow>();
    await tx.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'business_inquiry_updated', 'business_inquiry', ?, ?)")
      .bind(authorization.email, change.id, JSON.stringify({ before: { status: before.status, staffNote: before.staff_note }, after: { status: change.status, staffNote: change.staffNote } })).run();
    return after ? { inquiry: inquiry(after) } : null;
  });
  if (!result) return NextResponse.json({ ok: false, error: "Not found." }, { status: 404, headers: privateHeaders });
  return NextResponse.json({ ok: true, ...result }, { headers: privateHeaders });
});
