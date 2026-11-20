// Customers and their flight counts (server only). The rules for matching requests to customers are in lib/customer-keys.ts.
//
// A customer is created from a request the first time the admin opens the Customers screen (`syncCustomers`), so the public
// request form and its workflow are untouched. Requests are matched on the phone number first, then the email.
import { z } from "zod";
import { customerKeys, customerTags, flightsTotal, hasContactKey, type CustomerTag } from "@/lib/customer-keys";
import type { Database } from "@/lib/db";

/** The fields staff can enter for a customer (validated by the API). */
export const customerFields = z.object({
  fullName: z.string().trim().min(1).max(120),
  phone: z.string().trim().max(40).default(""),
  email: z.string().trim().max(254).default(""),
  organization: z.string().trim().max(160).default(""),
  notes: z.string().trim().max(4000).default(""),
  tags: z.array(z.enum(customerTags)).max(customerTags.length).default([]).transform((tags) => [...new Set(tags)]),
  companyId: z.string().uuid().nullable().default(null),
});

export type CustomerSummary = {
  id: string; fullName: string; phone: string; email: string; organization: string; createdAt: string;
  requests: number; systemFlights: number; manualFlights: number; flights: number; lastFlight: string | null;
  tags: CustomerTag[]; companyId: string | null; companyName: string;
};

/** Requests that have no customer yet become customers (or join the one with the same phone or email). Returns how many were linked. */
export async function syncCustomers(db: Database, limit = 500): Promise<number> {
  const pending = await db.prepare(
    "SELECT id, name, phone, email, organization FROM quotes WHERE customer_id IS NULL ORDER BY created_at LIMIT ?",
  ).bind(limit).all<{ id: string; name: string; phone: string; email: string; organization: string }>();
  if (!pending.results.length) return 0;
  let linked = 0;
  await db.transaction(async (tx) => {
    for (const quote of pending.results) {
      const keys = customerKeys(quote.phone, quote.email);
      if (!hasContactKey(keys)) continue;
      let customer = keys.phoneKey ? await tx.prepare("SELECT id FROM customers WHERE phone_key = ?").bind(keys.phoneKey).first<{ id: string }>() : null;
      if (!customer && keys.emailKey) customer = await tx.prepare("SELECT id FROM customers WHERE email_key = ?").bind(keys.emailKey).first<{ id: string }>();
      if (!customer) {
        const id = crypto.randomUUID();
        await tx.prepare(
          `INSERT INTO customers (id, full_name, phone, email, organization, phone_key, email_key, created_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'system') ON CONFLICT DO NOTHING`,
        ).bind(id, quote.name.trim().slice(0, 120) || "—", quote.phone.slice(0, 40), quote.email.slice(0, 254), quote.organization.slice(0, 160), keys.phoneKey, keys.emailKey).run();
        customer = (keys.phoneKey ? await tx.prepare("SELECT id FROM customers WHERE phone_key = ?").bind(keys.phoneKey).first<{ id: string }>() : null)
          ?? (keys.emailKey ? await tx.prepare("SELECT id FROM customers WHERE email_key = ?").bind(keys.emailKey).first<{ id: string }>() : null);
        if (!customer) continue;
      } else if (keys.emailKey) {
        // The customer is known by phone but has no email yet: remember this one (if no other customer uses it).
        await tx.prepare(
          `UPDATE customers SET email = ?, email_key = ?, updated_at = CURRENT_TIMESTAMP
           WHERE id = ? AND email_key = '' AND NOT EXISTS (SELECT 1 FROM customers WHERE email_key = ?)`,
        ).bind(quote.email.slice(0, 254), keys.emailKey, customer.id, keys.emailKey).run();
      }
      await tx.prepare("UPDATE quotes SET customer_id = ? WHERE id = ? AND customer_id IS NULL").bind(customer.id, quote.id).run();
      linked += 1;
    }
  });
  return linked;
}

type SummaryRow = {
  id: string; full_name: string; phone: string; email: string; organization: string; created_at: string;
  requests: number; system_flights: number; manual_flights: number; last_flight: string | null;
  tags: string[] | null; company_id: string | null; company_name: string | null;
};

const summary = (row: SummaryRow): CustomerSummary => ({
  id: row.id, fullName: row.full_name, phone: row.phone, email: row.email, organization: row.organization, createdAt: row.created_at,
  requests: row.requests, systemFlights: row.system_flights, manualFlights: row.manual_flights,
  flights: flightsTotal(row.system_flights, row.manual_flights), lastFlight: row.last_flight,
  tags: (row.tags ?? []).filter((tag): tag is CustomerTag => (customerTags as readonly string[]).includes(tag)),
  companyId: row.company_id, companyName: row.company_name ?? "",
});

const summarySelect = `
  SELECT c.id, c.full_name, c.phone, c.email, c.organization, c.created_at, c.tags, c.company_id,
    (SELECT co.name FROM companies co WHERE co.id = c.company_id) AS company_name,
    (SELECT count(*)::int FROM quotes q WHERE q.customer_id = c.id) AS requests,
    (SELECT count(*)::int FROM flight_legs fl JOIN quotes q ON q.id = fl.quote_id WHERE q.customer_id = c.id AND fl.completed_at IS NOT NULL) AS system_flights,
    (SELECT COALESCE(sum(cf.flights), 0)::int FROM customer_flights cf WHERE cf.customer_id = c.id) AS manual_flights,
    GREATEST(
      (SELECT max(fl.completed_at) FROM flight_legs fl JOIN quotes q ON q.id = fl.quote_id WHERE q.customer_id = c.id AND fl.completed_at IS NOT NULL),
      (SELECT max(cf.flown_on)::timestamptz FROM customer_flights cf WHERE cf.customer_id = c.id)
    ) AS last_flight
  FROM customers c`;

export type CustomerFilter = { search?: string; tag?: CustomerTag | ""; companyId?: string };

/** Customers, most flights first. `search` matches name, organization, company, phone digits or email; `tag` and `companyId` narrow it. */
export async function listCustomers(db: Database, filter: CustomerFilter = {}, limit = 300): Promise<CustomerSummary[]> {
  const term = (filter.search ?? "").trim().toLowerCase().replace(/[%_\\]/g, "").slice(0, 80);
  const where: string[] = [];
  const values: unknown[] = [];
  if (term) {
    const like = `%${term}%`;
    where.push("(lower(c.full_name) LIKE ? OR lower(c.organization) LIKE ? OR c.phone_key LIKE ? OR c.email_key LIKE ? OR c.company_id IN (SELECT id FROM companies WHERE lower(name) LIKE ?))");
    values.push(like, like, like, like, like);
  }
  if (filter.tag) { where.push("? = ANY(c.tags)"); values.push(filter.tag); }
  if (filter.companyId) { where.push("c.company_id = ?"); values.push(filter.companyId); }
  const result = await db.prepare(`${summarySelect} ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY c.updated_at DESC LIMIT ?`)
    .bind(...values, limit).all<SummaryRow>();
  return result.results.map(summary).sort((a, b) => b.flights - a.flights || b.requests - a.requests);
}

export type CustomerDetail = CustomerSummary & {
  notes: string; createdBy: string;
  quotes: Array<{ id: string; status: string; service: string; origin: string; destination: string; flightDate: string; passengers: number; createdAt: string }>;
  legs: Array<{ id: string; quoteId: string; origin: string; destination: string; completedAt: string; km: number | null; minutes: number | null }>;
  earlier: Array<{ id: string; flownOn: string | null; flights: number; origin: string; destination: string; note: string; recordedBy: string; createdAt: string }>;
};

export async function customerDetail(db: Database, id: string): Promise<CustomerDetail | null> {
  const row = await db.prepare(`${summarySelect} WHERE c.id = ?`).bind(id).first<SummaryRow>();
  if (!row) return null;
  const [extra, quotes, legs, earlier] = await Promise.all([
    db.prepare("SELECT notes, created_by FROM customers WHERE id = ?").bind(id).first<{ notes: string; created_by: string }>(),
    db.prepare(
      `SELECT id, status, service, origin, destination, flight_date, passengers, created_at
       FROM quotes WHERE customer_id = ? ORDER BY created_at DESC LIMIT 100`,
    ).bind(id).all<{ id: string; status: string; service: string; origin: string; destination: string; flight_date: string; passengers: number; created_at: string }>(),
    db.prepare(
      `SELECT fl.id, fl.quote_id, fl.origin, fl.destination, fl.completed_at, COALESCE(fl.actual_km, fl.planned_km)::float AS km, fl.block_minutes
       FROM flight_legs fl JOIN quotes q ON q.id = fl.quote_id
       WHERE q.customer_id = ? AND fl.completed_at IS NOT NULL ORDER BY fl.completed_at DESC LIMIT 200`,
    ).bind(id).all<{ id: string; quote_id: string; origin: string; destination: string; completed_at: string; km: number | null; block_minutes: number | null }>(),
    db.prepare(
      `SELECT id, to_char(flown_on, 'YYYY-MM-DD') AS flown_on, flights, origin, destination, note, recorded_by, created_at
       FROM customer_flights WHERE customer_id = ? ORDER BY flown_on DESC NULLS LAST, created_at DESC LIMIT 200`,
    ).bind(id).all<{ id: string; flown_on: string | null; flights: number; origin: string; destination: string; note: string; recorded_by: string; created_at: string }>(),
  ]);
  return {
    ...summary(row), notes: extra?.notes ?? "", createdBy: extra?.created_by ?? "",
    quotes: quotes.results.map((q) => ({ id: q.id, status: q.status, service: q.service, origin: q.origin, destination: q.destination, flightDate: q.flight_date, passengers: q.passengers, createdAt: q.created_at })),
    legs: legs.results.map((leg) => ({ id: leg.id, quoteId: leg.quote_id, origin: leg.origin, destination: leg.destination, completedAt: leg.completed_at, km: leg.km, minutes: leg.block_minutes })),
    earlier: earlier.results.map((f) => ({ id: f.id, flownOn: f.flown_on, flights: f.flights, origin: f.origin, destination: f.destination, note: f.note, recordedBy: f.recorded_by, createdAt: f.created_at })),
  };
}

/**
 * Erases a customer on their request: the customer record, their notes and earlier flights are deleted, and the personal
 * details are removed from their finished requests (completed or closed). Requests still open keep their details, because
 * the team needs them to answer; they are returned so staff can deal with them.
 */
export async function eraseCustomer(db: Database, id: string, actor: string): Promise<{ erased: boolean; anonymizedRequests: number; openRequests: string[] }> {
  return db.transaction(async (tx) => {
    const customer = await tx.prepare("SELECT id FROM customers WHERE id = ?").bind(id).first<{ id: string }>();
    if (!customer) return { erased: false, anonymizedRequests: 0, openRequests: [] };
    const open = await tx.prepare("SELECT id FROM quotes WHERE customer_id = ? AND status NOT IN ('completed', 'closed') ORDER BY created_at").bind(id).all<{ id: string }>();
    // The emails staff wrote to this person (and about their finished requests) hold their name and address, so they go too.
    await tx.prepare("DELETE FROM staff_messages WHERE (kind = 'customer' AND ref_id = ?) OR (kind = 'quote' AND ref_id IN (SELECT id FROM quotes WHERE customer_id = ? AND status IN ('completed', 'closed')))").bind(id, id).run();
    const done = await tx.prepare(
      `UPDATE quotes SET name = '[erased]', phone = '', email = '', organization = '', notes = '', customer_id = NULL
       WHERE customer_id = ? AND status IN ('completed', 'closed')`,
    ).bind(id).run();
    await tx.prepare("DELETE FROM customers WHERE id = ?").bind(id).run();
    await tx.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'customer_erased', 'customer', ?, ?)")
      .bind(actor, id, `anonymized ${done.meta.changes} finished request(s); ${open.results.length} open request(s) keep their details`).run();
    return { erased: true, anonymizedRequests: done.meta.changes, openRequests: open.results.map((row) => row.id) };
  });
}
