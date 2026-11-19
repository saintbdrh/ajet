// Customers against a real Postgres (lib/customers.ts): requests are matched into customers, flights are counted from
// completed legs plus earlier flights entered by hand, and erasing removes personal details without losing finished work.
import test from 'node:test';
import assert from 'node:assert/strict';
import { testDatabaseUrl, createTestDatabase, insertQuote } from './helpers/test-db.mjs';

const { syncCustomers, listCustomers, customerDetail, eraseCustomer } = await import('../lib/customers.ts');

const skip = !testDatabaseUrl && 'TEST_DATABASE_URL is not set';
function suite(name, run) {
  test(name, { skip }, async () => {
    const database = await createTestDatabase();
    try { await run(database); } finally { await database.close(); }
  });
}

/** A completed flight leg for a request. */
async function completedLeg(pool, quoteId, order = 1, km = 120) {
  await pool.query(
    `INSERT INTO flight_legs (id, quote_id, leg_order, origin, destination, planned_km, actual_km, block_minutes, pax, completed_at)
     VALUES ($1, $2, $3, 'Улаанбаатар', 'Тэрэлж', $4, $4, 45, 2, now())`,
    [`leg-${quoteId}-${order}`, quoteId, order, km],
  );
}
const setContact = (pool, id, phone, email, name = 'Бат') => pool.query('UPDATE quotes SET phone = $2, email = $3, name = $4 WHERE id = $1', [id, phone, email, name]);

suite('Requests from the same phone or email become one customer', async ({ db, pool }) => {
  const a = await insertQuote(pool, 'requested'); await setContact(pool, a, '+976 9911-2233', 'bat@example.com');
  const b = await insertQuote(pool, 'requested'); await setContact(pool, b, '99112233', '');              // same phone, no email
  const c = await insertQuote(pool, 'requested'); await setContact(pool, c, '88001122', 'BAT@example.com'); // same email, other phone
  const d = await insertQuote(pool, 'requested'); await setContact(pool, d, '77003344', 'dolgor@example.com', 'Долгор');
  assert.equal(await syncCustomers(db), 4);
  const customers = await listCustomers(db);
  assert.equal(customers.length, 2, 'Bat and Dolgor');
  assert.equal(customers.find((customer) => customer.fullName === 'Бат').requests, 3);
  assert.equal(await syncCustomers(db), 0, 'running it again changes nothing');
});

suite('A request with no usable phone or email is left unlinked, not invented as a customer', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'requested'); await setContact(pool, id, '12', '');
  assert.equal(await syncCustomers(db), 0);
  assert.equal((await listCustomers(db)).length, 0);
  assert.equal((await pool.query('SELECT customer_id FROM quotes WHERE id = $1', [id])).rows[0].customer_id, null);
});

suite('Flights are counted from completed legs plus earlier flights entered by hand', async ({ db, pool }) => {
  const a = await insertQuote(pool, 'completed'); await setContact(pool, a, '99112233', '');
  const b = await insertQuote(pool, 'confirmed'); await setContact(pool, b, '99112233', '');
  await completedLeg(pool, a, 1); await completedLeg(pool, a, 2, 80);
  // A confirmed but not yet flown leg must not count.
  await pool.query(`INSERT INTO flight_legs (id, quote_id, leg_order, origin, destination, planned_km) VALUES ('planned-leg', $1, 1, 'A', 'B', 50)`, [b]);
  await syncCustomers(db);
  const [customer] = await listCustomers(db);
  assert.equal(customer.systemFlights, 2);
  assert.equal(customer.flights, 2);
  await pool.query(`INSERT INTO customer_flights (customer_id, flown_on, flights, recorded_by) VALUES ($1, '2024-06-01', 5, 'dispatcher@example.com')`, [customer.id]);
  const after = await customerDetail(db, customer.id);
  assert.equal(after.systemFlights, 2);
  assert.equal(after.manualFlights, 5);
  assert.equal(after.flights, 7);
  assert.equal(after.requests, 2);
  assert.equal(after.legs.length, 2);
  assert.equal(after.earlier.length, 1);
});

suite('Two customers cannot share a phone number or an email', async ({ pool }) => {
  await pool.query(`INSERT INTO customers (full_name, phone, phone_key) VALUES ('A', '99112233', '99112233')`);
  await assert.rejects(pool.query(`INSERT INTO customers (full_name, phone, phone_key) VALUES ('B', '+976 99112233', '99112233')`), /customers_phone_key_idx/);
  await assert.rejects(pool.query(`INSERT INTO customers (full_name) VALUES ('Nobody')`), /customers_has_contact/);
});

suite('Erasing removes the customer and personal details from finished requests, keeps open ones for the team', async ({ db, pool }) => {
  const finished = await insertQuote(pool, 'completed'); await setContact(pool, finished, '99112233', 'bat@example.com');
  const open = await insertQuote(pool, 'requested'); await setContact(pool, open, '99112233', 'bat@example.com');
  await completedLeg(pool, finished);
  await syncCustomers(db);
  const [customer] = await listCustomers(db);
  await pool.query(`INSERT INTO customer_flights (customer_id, flights, recorded_by) VALUES ($1, 3, 'x')`, [customer.id]);

  const result = await eraseCustomer(db, customer.id, 'owner@example.com');
  assert.equal(result.erased, true);
  assert.equal(result.anonymizedRequests, 1);
  assert.deepEqual(result.openRequests, [open]);
  assert.equal((await pool.query('SELECT count(*)::int AS n FROM customers')).rows[0].n, 0);
  assert.equal((await pool.query('SELECT count(*)::int AS n FROM customer_flights')).rows[0].n, 0);
  const done = (await pool.query('SELECT name, phone, email, customer_id FROM quotes WHERE id = $1', [finished])).rows[0];
  assert.deepEqual(done, { name: '[erased]', phone: '', email: '', customer_id: null });
  const stillOpen = (await pool.query('SELECT name, phone, customer_id FROM quotes WHERE id = $1', [open])).rows[0];
  assert.equal(stillOpen.phone, '99112233', 'an open request keeps its contact so the team can still answer');
  assert.equal(stillOpen.customer_id, null);
  assert.equal((await pool.query('SELECT count(*)::int AS n FROM flight_legs')).rows[0].n, 1, 'the flight itself stays in the statistics');
  assert.equal((await pool.query(`SELECT count(*)::int AS n FROM admin_audit_log WHERE action = 'customer_erased'`)).rows[0].n, 1);
  assert.equal((await eraseCustomer(db, customer.id, 'owner@example.com')).erased, false, 'erasing twice is harmless');
});
