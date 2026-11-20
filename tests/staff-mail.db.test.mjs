// Staff email, admin profiles, saved templates and the Today counts against a real Postgres (migration 0016, lib/staff-mail.ts, lib/today.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { testDatabaseUrl, createTestDatabase, insertQuote } from './helpers/test-db.mjs';

const { mailTarget, savedTemplates, previewTemplate, sendStaffMail, staffMailHistory } = await import('../lib/staff-mail.ts');
const { eraseCustomer } = await import('../lib/customers.ts');
const { todayItems } = await import('../lib/today.ts');

const skip = !testDatabaseUrl && 'TEST_DATABASE_URL is not set';
function suite(name, run) {
  test(name, { skip }, async () => {
    const database = await createTestDatabase();
    try { await run(database); } finally { await database.close(); }
  });
}

/** An email channel that records what it is asked to send. */
function fakeEmail({ configured = true, result = { ok: true } } = {}) {
  const sent = [];
  const email = { configured: () => configured, send: async (message) => { sent.push(message); return result; } };
  return { sent, adapters: { email, sms: email, telegram: email } };
}
const env = {};

async function newCustomer(pool, name = 'Бат', email = 'bat@example.com') {
  const { rows } = await pool.query(`INSERT INTO customers (full_name, email, email_key) VALUES ($1, $2, lower($2)) RETURNING id::text AS id`, [name, email]);
  return rows[0].id;
}
async function newApplication(pool, email = 'applicant@example.com') {
  const { randomUUID } = await import('node:crypto');
  const id = randomUUID();
  await pool.query(`INSERT INTO career_interests (id, locale, full_name, email, area) VALUES ($1, 'en', 'Sam Applicant', $2, 1)`, [id, email]);
  return id;
}

suite('The recipient comes from the record, with the values that fill the template', async ({ db, pool }) => {
  const quoteId = await insertQuote(pool, 'quoted', { email: 'client@example.com', locale: 'en' });
  const quote = await mailTarget(db, 'quote', quoteId);
  assert.equal(quote.email, 'client@example.com');
  assert.equal(quote.locale, 'en');
  assert.equal(quote.vars.reference, quoteId);
  assert.equal(quote.vars.route, 'Улаанбаатар – Тэрэлж');
  const customer = await mailTarget(db, 'customer', await newCustomer(pool));
  assert.deepEqual([customer.name, customer.email, customer.locale], ['Бат', 'bat@example.com', 'mn']);
  const applicant = await mailTarget(db, 'application', await newApplication(pool));
  assert.deepEqual([applicant.name, applicant.locale], ['Sam Applicant', 'en']);
  assert.equal(await mailTarget(db, 'quote', 'Q-NOPE'), null);
  assert.equal(await mailTarget(db, 'customer', '00000000-0000-0000-0000-000000000000'), null);
});

suite('A sent email is delivered to the address on the record and kept in the history', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'quoted');
  const target = await mailTarget(db, 'quote', id);
  const { sent, adapters } = fakeEmail();
  const result = await sendStaffMail(db, env, { target, locale: 'mn', subject: 'Сайн уу', body: 'Мессеж', sentBy: 'dispatcher@example.com', replyTo: 'dispatcher@example.com' }, { adapters });
  assert.deepEqual(result, { ok: true });
  assert.deepEqual(sent, [{ to: 'client@example.com', subject: 'Сайн уу', body: 'Мессеж', replyTo: 'dispatcher@example.com' }]);
  const history = await staffMailHistory(db, 'quote', id);
  assert.equal(history.length, 1);
  assert.deepEqual([history[0].status, history[0].sent_by, history[0].locale, history[0].to_email], ['sent', 'dispatcher@example.com', 'mn', 'client@example.com']);
  assert.deepEqual(await staffMailHistory(db, 'customer', id), [], 'history is per record');
});

suite('A failed send is recorded with a short reason and is not reported as sent', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'quoted');
  const target = await mailTarget(db, 'quote', id);
  const { adapters } = fakeEmail({ result: { ok: false, error: 'Resend answered HTTP 422.', retryable: false } });
  const result = await sendStaffMail(db, env, { target, locale: 'en', subject: 'S', body: 'B', sentBy: 'a@example.com' }, { adapters });
  assert.equal(result.ok, false);
  assert.doesNotMatch(result.error, /Resend|422/, 'the screen gets a plain message, the detail stays in the history');
  const [row] = await staffMailHistory(db, 'quote', id);
  assert.deepEqual([row.status, row.error], ['failed', 'Resend answered HTTP 422.']);
});

suite('Nothing is sent, or logged, to a person with no address or when email is not set up', async ({ db, pool }) => {
  const noEmail = await insertQuote(pool, 'quoted', { email: '' });
  const { sent, adapters } = fakeEmail();
  const withoutAddress = await sendStaffMail(db, env, { target: await mailTarget(db, 'quote', noEmail), locale: 'mn', subject: 'S', body: 'B', sentBy: 'a@example.com' }, { adapters });
  assert.equal(withoutAddress.ok, false);
  const id = await insertQuote(pool, 'quoted');
  const unconfigured = fakeEmail({ configured: false });
  const notSetUp = await sendStaffMail(db, env, { target: await mailTarget(db, 'quote', id), locale: 'mn', subject: 'S', body: 'B', sentBy: 'a@example.com' }, { adapters: unconfigured.adapters });
  assert.equal(notSetUp.ok, false);
  assert.equal(sent.length + unconfigured.sent.length, 0);
  assert.equal((await pool.query('SELECT count(*)::int AS n FROM staff_messages')).rows[0].n, 0);
});

suite('The welcome email is sent without being stored as a message to a record', async ({ db }) => {
  const { sent, adapters } = fakeEmail();
  const target = { kind: 'customer', refId: 'new@example.com', email: 'new@example.com', name: 'New', locale: 'en', vars: {} };
  await sendStaffMail(db, env, { target, locale: 'en', subject: 'Welcome', body: 'Hi', sentBy: 'owner@example.com', log: false }, { adapters });
  assert.equal(sent.length, 1);
  assert.deepEqual(await staffMailHistory(db, 'customer', 'new@example.com'), []);
});

suite('A saved template wins over the built-in one, per language', async ({ db, pool }) => {
  const vars = { name: 'Бат', reference: 'Q-1', route: 'A – B', staff: 'Дорж' };
  let saved = await savedTemplates(db);
  assert.match(previewTemplate(saved, 'quote_received', 'mn', vars).body, /Бат/);
  assert.equal(previewTemplate(saved, 'quote_received', 'mn', vars).custom, false);
  await pool.query(`INSERT INTO email_templates (key, locale, subject, body, updated_by) VALUES ('quote_received', 'mn', 'Шинэ гарчиг {reference}', 'Сайн уу {name}', 'owner@example.com')`);
  saved = await savedTemplates(db);
  assert.deepEqual(previewTemplate(saved, 'quote_received', 'mn', vars), { subject: 'Шинэ гарчиг Q-1', body: 'Сайн уу Бат', custom: true });
  assert.equal(previewTemplate(saved, 'quote_received', 'en', vars).custom, false, 'English is untouched');
  assert.equal(previewTemplate(saved, 'nope', 'en', vars), null);
});

suite('The database refuses bad profiles, templates and messages', async ({ pool }) => {
  await assert.rejects(pool.query(`INSERT INTO admin_profiles (email, full_name, updated_by) VALUES ('Bat@Example.com', 'Bat', 'x')`), /admin_profiles_email_check/);
  await assert.rejects(pool.query(`INSERT INTO admin_profiles (email, full_name, locale, updated_by) VALUES ('bat@example.com', 'Bat', 'fr', 'x')`), /admin_profiles_locale_check/);
  await assert.rejects(pool.query(`INSERT INTO email_templates (key, locale, subject, body, updated_by) VALUES ('Bad Key', 'mn', 's', 'b', 'x')`), /email_templates_key_check/);
  await assert.rejects(pool.query(`INSERT INTO email_templates (key, locale, subject, body, updated_by) VALUES ('ok_key', 'mn', '  ', 'b', 'x')`), /email_templates_subject_check/);
  await assert.rejects(pool.query(`INSERT INTO staff_messages (kind, ref_id, locale, to_email, subject, body, sent_by, status) VALUES ('other', 'x', 'mn', 'a@b.co', 's', 'b', 'x', 'sent')`), /staff_messages_kind_check/);
  await assert.rejects(pool.query(`INSERT INTO staff_messages (kind, ref_id, locale, to_email, subject, body, sent_by, status) VALUES ('quote', 'x', 'mn', 'a@b.co', 's', 'b', 'x', 'queued')`), /staff_messages_status_check/);
});

suite('Erasing a customer erases the emails written to them and about their finished requests', async ({ db, pool }) => {
  const customerId = await newCustomer(pool, 'Бат', 'bat@example.com');
  const finished = await insertQuote(pool, 'completed', { email: 'bat@example.com' });
  const open = await insertQuote(pool, 'quoted', { email: 'bat@example.com' });
  await pool.query('UPDATE quotes SET customer_id = $1 WHERE id = ANY($2)', [customerId, [finished, open]]);
  const other = await insertQuote(pool, 'quoted', { email: 'other@example.com' });
  const { adapters } = fakeEmail();
  for (const [kind, ref] of [['customer', customerId], ['quote', finished], ['quote', open], ['quote', other]]) {
    await sendStaffMail(db, env, { target: await mailTarget(db, kind, ref), locale: 'mn', subject: 'S', body: 'B', sentBy: 'a@example.com' }, { adapters });
  }
  await eraseCustomer(db, customerId, 'owner@example.com');
  const left = (await pool.query(`SELECT kind, ref_id FROM staff_messages ORDER BY ref_id`)).rows.map((row) => row.ref_id).sort();
  assert.deepEqual(left, [open, other].sort(), 'the open request keeps its history, other people are untouched');
});

suite('Today counts what needs attention, and only what the role is responsible for', async ({ db, pool }) => {
  await insertQuote(pool, 'requested'); await insertQuote(pool, 'requested');
  await insertQuote(pool, 'in_review'); await insertQuote(pool, 'quoted'); await insertQuote(pool, 'approved');
  await newApplication(pool);
  await pool.query(`INSERT INTO notification_outbox (event, audience, channel, recipient, body, idempotency_key, status) VALUES ('new_request', 'staff', 'email', 'a@b.co', 'x', 'k1', 'failed')`);
  await pool.query(`INSERT INTO staff_members (full_name, role_title, licence_name, licence_expires_on, created_by) VALUES ('Pilot', 'Pilot', 'ATPL', current_date + 10, 'owner@example.com')`);
  const byId = (items) => Object.fromEntries(items.map((item) => [item.id, item.count]));
  const owner = byId(await todayItems(db, { role: 'owner' }));
  assert.deepEqual(owner, { new_requests: 2, in_review: 1, waiting_client: 1, awaiting_confirmation: 1, flights_soon: 0, new_applications: 1, licences: 1, failed_messages: 1 });
  assert.deepEqual(Object.keys(byId(await todayItems(db, { role: 'dispatcher' }))), ['new_requests', 'in_review', 'waiting_client', 'awaiting_confirmation', 'flights_soon']);
  assert.deepEqual(Object.keys(byId(await todayItems(db, { role: 'hr' }))), ['new_applications', 'licences']);
  assert.deepEqual(await todayItems(db, { role: 'content_editor' }), []);
  // Combined roles: a content editor who is also a dispatcher sees the dispatcher's items, and nothing of HR's.
  assert.deepEqual(Object.keys(byId(await todayItems(db, { role: 'content_editor', extraRoles: ['dispatcher'] }))), ['new_requests', 'in_review', 'waiting_client', 'awaiting_confirmation', 'flights_soon']);
});
