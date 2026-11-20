// Company accounts (server only): a company groups several customers (its contacts) so staff see who flies for whom.
// Owners and dispatchers only, like customers. Deleting a company unlinks its contacts and never deletes them.
import { z } from "zod";
import type { Database } from "@/lib/db";

export const companyFields = z.object({
  name: z.string().trim().min(1).max(160),
  registerNumber: z.string().trim().max(40).default(""),
  phone: z.string().trim().max(40).default(""),
  email: z.string().trim().max(254).default(""),
  address: z.string().trim().max(400).default(""),
  notes: z.string().trim().max(4000).default(""),
});
export type CompanyFields = z.infer<typeof companyFields>;

export type CompanySummary = CompanyFields & { id: string; contacts: number; requests: number; lastRequest: string | null; createdAt: string };

type Row = {
  id: string; name: string; register_number: string; phone: string; email: string; address: string; notes: string; created_at: string;
  contacts: number; requests: number; last_request: string | null;
};

const select = `
  SELECT co.id, co.name, co.register_number, co.phone, co.email, co.address, co.notes, co.created_at,
    (SELECT count(*)::int FROM customers c WHERE c.company_id = co.id) AS contacts,
    (SELECT count(*)::int FROM quotes q JOIN customers c ON c.id = q.customer_id WHERE c.company_id = co.id) AS requests,
    (SELECT max(q.created_at) FROM quotes q JOIN customers c ON c.id = q.customer_id WHERE c.company_id = co.id) AS last_request
  FROM companies co`;

const summary = (row: Row): CompanySummary => ({
  id: row.id, name: row.name, registerNumber: row.register_number, phone: row.phone, email: row.email, address: row.address, notes: row.notes,
  createdAt: row.created_at, contacts: row.contacts, requests: row.requests, lastRequest: row.last_request,
});

export async function listCompanies(db: Database, search = ""): Promise<CompanySummary[]> {
  const term = search.trim().toLowerCase().replace(/[%_\\]/g, "").slice(0, 80);
  const rows = term
    ? await db.prepare(`${select} WHERE lower(co.name) LIKE ? OR lower(co.register_number) LIKE ? OR lower(co.email) LIKE ? ORDER BY lower(co.name) LIMIT 300`)
      .bind(`%${term}%`, `%${term}%`, `%${term}%`).all<Row>()
    : await db.prepare(`${select} ORDER BY lower(co.name) LIMIT 300`).all<Row>();
  return rows.results.map(summary);
}

export async function getCompany(db: Database, id: string): Promise<CompanySummary | null> {
  const row = await db.prepare(`${select} WHERE co.id = ?`).bind(id).first<Row>();
  return row ? summary(row) : null;
}

/** Same name (ignoring case and spaces at the ends) as another company. */
export async function companyNameTaken(db: Database, name: string, exceptId?: string): Promise<boolean> {
  const row = await db.prepare("SELECT id FROM companies WHERE lower(btrim(name)) = lower(btrim(?)) AND id::text <> ?").bind(name, exceptId ?? "").first();
  return Boolean(row);
}
