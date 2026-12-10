// The notification queue against a real Postgres (lib/notifications.ts):
// nothing is lost when a channel fails, nothing is sent twice, and SMS falls back to email.
import test from 'node:test';
import assert from 'node:assert/strict';
import { testDatabaseUrl, createTestDatabase, insertQuote } from './helpers/test-db.mjs';

const { notifyStaff, notifyClient, processOutbox, sendOfferEmail, retryDelays } = await import('../lib/notifications.ts');
const { smsAdapter, mockSmsTransport } = await import('../lib/notification-channels.ts');

const skip = !testDatabaseUrl && 'TEST_DATABASE_URL is not set';
const env = { RESEND_API_KEY: 'k', QUOTE_FROM_EMAIL: 'ajet@example.com', QUOTE_TO_EMAIL: 'ops@example.com', SMS_PROVIDER: 'mock', SMS_SENDER: 'AJET' };
const alert = (quoteId, extra = {}) => ({ quoteId, name: 'Бат', phone: '+97699112233', date: '2026-11-20', service: 'Charter', route: 'UB -> Terelj', passengers: 2, ...extra });

/** A channel that records what it was asked to send and answers from a script. */
function fakeChannel(answer = () => ({ ok: true })) {
  const calls = [];
  return {
    calls,
    configured: () => true,
    async send(message) { calls.push(message); return answer(message, calls.length); },
  };
}
const adapters = (overrides = {}) => ({ email: fakeChannel(), sms: fakeChannel(), telegram: { configured: () => false, send: async () => ({ ok: false, error: 'off', retryable: false }) }, ...overrides });
const outbox = async (pool) => (await pool.query('SELECT channel, recipient, status, attempts, last_error, quote_id FROM notification_outbox ORDER BY id')).rows;

function suite(name, run) {
  test(name, { skip }, async () => {
    const database = await createTestDatabase();
    try { await run(database); } finally { await database.close(); }
  });
}

suite('With no recipients set up, the alert goes to QUOTE_TO_EMAIL as before', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'requested');
  const set = adapters();
  const result = await notifyStaff(db, env, 'request_received', alert(id), { adapters: set });
  assert.deepEqual(result, { configured: true, queued: 1, sent: 1, retrying: 0, failed: 0 });
  assert.equal(set.email.calls.length, 1);
  assert.equal(set.email.calls[0].to, 'ops@example.com');
  assert.match(set.email.calls[0].subject, /Service request/);
  assert.equal(set.sms.calls.length, 0);
});

suite('Nothing configured is reported as a set-up problem, not as a failed delivery', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'requested');
  const none = { email: { configured: () => false, send: async () => ({ ok: false, error: '', retryable: false }) }, sms: { configured: () => false, send: async () => ({ ok: false, error: '', retryable: false }) }, telegram: { configured: () => false, send: async () => ({ ok: false, error: '', retryable: false }) } };
  const result = await notifyStaff(db, {}, 'request_received', alert(id), { adapters: none });
  assert.equal(result.configured, false);
  assert.deepEqual(await outbox(pool), []);
});

suite('Recipients chosen in the admin get SMS in their language, only for the events they picked', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'requested');
  await pool.query("INSERT INTO notification_recipients (name, phone, locale, sms, events) VALUES ('Dispatcher', '+97699112233', 'mn', 1, '[\"request_received\"]')");
  await pool.query("INSERT INTO notification_recipients (name, phone, locale, sms, events) VALUES ('Manager', '+97688001122', 'en', 1, '[\"flight_confirmed\"]')");
  await pool.query("INSERT INTO notification_recipients (name, phone, locale, sms, active, events) VALUES ('Left the company', '+97677001122', 'mn', 1, 0, '[\"request_received\"]')");
  const set = adapters();
  await notifyStaff(db, env, 'request_received', alert(id), { adapters: set });
  assert.deepEqual(set.sms.calls.map((call) => call.to), ['+97699112233'], 'only the active person who asked for this event');
  assert.match(set.sms.calls[0].body, /Шинэ хүсэлт/, 'in Mongolian');
  assert.equal(set.email.calls.length, 0, 'SMS replaces the email for this person');
  const later = await insertQuote(pool, 'approved');
  const set2 = adapters();
  await notifyStaff(db, env, 'flight_confirmed', alert(later), { adapters: set2 });
  assert.deepEqual(set2.sms.calls.map((call) => call.to), ['+97688001122']);
  assert.match(set2.sms.calls[0].body, /confirmed/, 'in English');
});

suite('Edited SMS texts from the admin Text screen are used', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'requested');
  await pool.query("INSERT INTO notification_recipients (name, phone, locale, sms) VALUES ('Dispatcher', '+97699112233', 'mn', 1)");
  await pool.query("INSERT INTO site_copy (locale, key, value) VALUES ('mn', 'smsRequestReceived', 'ШИНЭ {id} {name}')");
  const set = adapters();
  await notifyStaff(db, env, 'request_received', alert(id), { adapters: set });
  assert.equal(set.sms.calls[0].body, `ШИНЭ ${id} Бат`);
});

suite('The same alert is never sent twice, however often it is triggered', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'requested');
  await pool.query("INSERT INTO notification_recipients (name, phone, locale, sms) VALUES ('Dispatcher', '+97699112233', 'mn', 1)");
  const set = adapters();
  for (let i = 0; i < 3; i += 1) await notifyStaff(db, env, 'request_received', alert(id), { adapters: set });
  await Promise.all([1, 2, 3, 4].map(() => notifyStaff(db, env, 'request_received', alert(id), { adapters: set })));
  assert.equal(set.sms.calls.length, 1, 'one SMS');
  assert.equal((await outbox(pool)).length, 1);
  // A different request, or a different revision of the same event, is a different message.
  const other = await insertQuote(pool, 'requested');
  await notifyStaff(db, env, 'request_received', alert(other), { adapters: set });
  assert.equal(set.sms.calls.length, 2);
});

suite('A failed SMS is kept and retried later with a delay, the team is emailed at once, and the request is untouched', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'requested');
  await pool.query("INSERT INTO notification_recipients (name, phone, locale, sms) VALUES ('Dispatcher', '+97699112233', 'mn', 1)");
  let up = false;
  const sms = fakeChannel(() => (up ? { ok: true } : { ok: false, error: 'operator timeout', retryable: true }));
  const set = adapters({ sms });
  const result = await notifyStaff(db, env, 'request_received', alert(id), { adapters: set });
  // The SMS is retried later, but the team does not wait for it: the email fallback goes out now.
  assert.deepEqual({ sent: result.sent, retrying: result.retrying, failed: result.failed }, { sent: 1, retrying: 1, failed: 0 });
  assert.equal(set.email.calls.length, 1);
  assert.equal(set.email.calls[0].to, 'ops@example.com');
  let [row] = await outbox(pool);
  assert.equal(row.channel, 'sms');
  assert.equal(row.status, 'pending');
  assert.equal(row.attempts, 1);
  assert.equal(row.last_error, 'operator timeout');
  const wait = (await pool.query("SELECT extract(epoch FROM next_attempt_at - now()) AS s FROM notification_outbox WHERE channel = 'sms'")).rows[0].s;
  assert.ok(wait > retryDelays[0] - 5 && wait <= retryDelays[0], `first retry in about ${retryDelays[0]} seconds, got ${wait}`);
  assert.equal((await pool.query('SELECT status FROM quotes WHERE id = $1', [id])).rows[0].status, 'requested');

  // Nothing is due yet: a scheduler run sends nothing.
  assert.deepEqual(await processOutbox(db, env, { adapters: set }), { sent: 0, retrying: 0, failed: 0 });
  assert.equal(sms.calls.length, 1);
  // Later, the operator is back: the same message goes out, once.
  up = true;
  await pool.query("UPDATE notification_outbox SET next_attempt_at = now() - interval '1 second'");
  assert.deepEqual(await processOutbox(db, env, { adapters: set }), { sent: 1, retrying: 0, failed: 0 });
  [row] = await outbox(pool);
  assert.equal(row.status, 'sent');
  assert.equal(row.attempts, 2);
  assert.equal(sms.calls.length, 2);
  assert.equal(sms.calls[1].body, sms.calls[0].body, 'the same text');
  await pool.query("UPDATE notification_outbox SET next_attempt_at = now() - interval '1 second'");
  assert.equal((await processOutbox(db, env, { adapters: set })).sent, 0, 'a sent message is never sent again');
  assert.equal(set.email.calls.length, 1, 'the fallback email was sent once, not again');
  const log = (await pool.query("SELECT channel, succeeded FROM quote_notification_attempts WHERE quote_id = $1 ORDER BY id", [id])).rows;
  assert.deepEqual(log, [{ channel: 'sms', succeeded: 0 }, { channel: 'email', succeeded: 1 }, { channel: 'sms', succeeded: 1 }], 'every attempt is logged');
});

suite('An SMS that cannot be delivered falls back to email once, and a reply is never lost', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'requested');
  await pool.query("INSERT INTO notification_recipients (name, phone, email, locale, sms) VALUES ('Dispatcher', '+97699112233', 'dispatcher@example.com', 'mn', 1)");
  const set = adapters({ sms: fakeChannel(() => ({ ok: false, error: 'number not reachable', retryable: false })) });
  const result = await notifyStaff(db, env, 'request_received', alert(id), { adapters: set });
  assert.equal(result.failed, 1);
  assert.equal(set.email.calls.length, 1, 'the email went out in the same call');
  assert.equal(set.email.calls[0].to, 'dispatcher@example.com');
  assert.match(set.email.calls[0].body, /Шинэ|Үйлчилгээний хүсэлт/);
  assert.deepEqual((await outbox(pool)).map((row) => `${row.channel}:${row.status}`), ['sms:failed', 'email:sent']);
  // Running everything again changes nothing.
  await notifyStaff(db, env, 'request_received', alert(id), { adapters: set });
  await processOutbox(db, env, { adapters: set });
  assert.equal(set.email.calls.length, 1);
});

suite('SMS that is asked for but not set up yet still reaches the person by email', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'requested');
  await pool.query("INSERT INTO notification_recipients (name, phone, email, locale, sms) VALUES ('Dispatcher', '+97699112233', 'dispatcher@example.com', 'en', 1)");
  const set = adapters({ sms: { configured: () => false, send: async () => ({ ok: false, error: 'off', retryable: false }) } });
  await notifyStaff(db, { ...env, SMS_PROVIDER: undefined }, 'request_received', alert(id), { adapters: set });
  assert.deepEqual(set.email.calls.map((call) => call.to), ['dispatcher@example.com']);
});

suite('Telegram keeps working beside SMS and email, and its failure affects nothing else', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'requested');
  const telegram = { configured: () => true, calls: [], send: async (m) => { telegram.calls.push(m); return { ok: false, error: 'Telegram answered HTTP 502.', retryable: true }; } };
  const set = adapters({ telegram });
  const result = await notifyStaff(db, { ...env, TELEGRAM_BOT_TOKEN: 't', TELEGRAM_CHAT_ID: '-100123' }, 'request_received', alert(id), { adapters: set });
  assert.equal(telegram.calls[0].to, '-100123');
  assert.equal(set.email.calls.length, 1);
  assert.deepEqual({ sent: result.sent, retrying: result.retrying }, { sent: 1, retrying: 1 });
});

suite('Two servers running the retry job at once send each message once', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'requested');
  await pool.query("INSERT INTO notification_recipients (name, phone, locale, sms) VALUES ('A', '+97699112233', 'mn', 1), ('B', '+97688001122', 'mn', 1), ('C', '+97677001122', 'mn', 1)");
  const sms = fakeChannel(async () => { await new Promise((resolve) => setTimeout(resolve, 80)); return { ok: false, error: 'timeout', retryable: true }; });
  const set = adapters({ sms });
  await notifyStaff(db, env, 'request_received', alert(id), { adapters: set });
  assert.equal(sms.calls.length, 3);
  await pool.query("UPDATE notification_outbox SET next_attempt_at = now() - interval '1 second'");
  sms.calls.length = 0;
  await Promise.all([processOutbox(db, env, { adapters: set }), processOutbox(db, env, { adapters: set }), processOutbox(db, env, { adapters: set })]);
  assert.equal(sms.calls.length, 3, 'three messages, three sends');
  assert.deepEqual((await outbox(pool)).filter((row) => row.channel === 'sms').map((row) => row.attempts), [2, 2, 2]);
  assert.equal(set.email.calls.length, 3, 'one fallback email each, sent on the first failure only');
});

suite('A message gives up after its last attempt and says so', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'requested');
  await pool.query("INSERT INTO notification_recipients (name, phone, locale, sms) VALUES ('A', '+97699112233', 'mn', 1)");
  const set = adapters({ sms: fakeChannel(() => ({ ok: false, error: 'always down', retryable: true })) });
  await notifyStaff(db, env, 'request_received', alert(id), { adapters: set });
  for (let i = 0; i < 6; i += 1) {
    await pool.query("UPDATE notification_outbox SET next_attempt_at = now() - interval '1 second'");
    await processOutbox(db, env, { adapters: set });
  }
  const [row] = await outbox(pool);
  assert.equal(row.status, 'failed');
  assert.equal(row.attempts, 4, 'SMS is tried four times');
  assert.equal(row.last_error, 'always down');
});

suite('Client confirmation email is queued with retry, once', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'approved');
  let up = false;
  const email = fakeChannel(() => (up ? { ok: true } : { ok: false, error: 'Resend answered HTTP 503.', retryable: true }));
  const set = adapters({ email });
  const message = { event: 'flight_confirmed', quoteId: id, to: 'client@example.com', subject: 'Confirmed', body: 'See you' };
  assert.equal((await notifyClient(db, env, message, { adapters: set })).retrying, 1);
  await notifyClient(db, env, message, { adapters: set });
  assert.equal(email.calls.length, 1, 'asking again does not send again');
  up = true;
  await pool.query("UPDATE notification_outbox SET next_attempt_at = now() - interval '1 second'");
  assert.equal((await processOutbox(db, env, { adapters: set })).sent, 1);
  assert.equal(email.calls[1].to, 'client@example.com');
  assert.equal((await notifyClient(db, env, { ...message, to: '' }, { adapters: set })).configured, false);
});

suite('The offer email is sent once and never stored, because it carries the private link', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'in_review');
  const set = adapters();
  const ok = await sendOfferEmail(db, env, { quoteId: id, to: 'client@example.com', subject: 'Offer', body: 'https://ajet.example/mn/quote/response#SECRET' }, { adapters: set });
  assert.equal(ok.ok, true);
  assert.deepEqual(await outbox(pool), [], 'nothing about the offer is queued');
  assert.equal((await pool.query("SELECT count(*)::int AS n FROM notification_outbox WHERE body LIKE '%SECRET%'")).rows[0].n, 0);
  const bad = adapters({ email: fakeChannel(() => ({ ok: false, error: 'Resend answered HTTP 500.', retryable: true })) });
  assert.equal((await sendOfferEmail(db, env, { quoteId: id, to: 'client@example.com', subject: 'Offer', body: 'x' }, { adapters: bad })).ok, false);
  const log = (await pool.query("SELECT event, channel, succeeded FROM quote_notification_attempts WHERE quote_id = $1 ORDER BY id", [id])).rows;
  assert.deepEqual(log, [{ event: 'quote_sent', channel: 'email', succeeded: 1 }, { event: 'quote_sent', channel: 'email', succeeded: 0 }]);
});

suite('The database refuses malformed recipients', async ({ pool }) => {
  const insert = (phone, email, extra = '') => pool.query(`INSERT INTO notification_recipients (name, phone, email ${extra ? ', ' + extra.split('=')[0] : ''}) VALUES ('X', $1, $2 ${extra ? ', ' + extra.split('=')[1] : ''})`, [phone, email]);
  await assert.rejects(insert('99112233', ''), /check/, 'a phone must be +976 and 8 digits');
  await assert.rejects(insert('+9769911223', ''), /check/);
  await assert.rejects(insert('', ''), /check/, 'a recipient needs a phone or an email');
  await assert.rejects(insert('', 'Not@Lower.case'), /check/, 'emails are stored lower-case');
  await assert.rejects(insert('', 'ops@example.com', 'sms=1'), /check/, 'SMS needs a phone');
  await insert('+97699112233', '');
  await insert('', 'ops@example.com', 'sms=0');
});

suite('A Merch order alert reaches the people told about requests, with no request link', async ({ db, pool }) => {
  // Recipients created with the default events (migration 0035) get Merch orders and partnership enquiries.
  await pool.query("INSERT INTO notification_recipients (name, phone, locale, sms) VALUES ('A', '+97699112233', 'mn', 1)");
  const set = adapters();
  const result = await notifyStaff(db, env, 'shop_order_received', { quoteId: 'S-20261202-AB12CD34', name: 'Бат', phone: '+97699112233', notes: 'Малгай × 2' }, { adapters: set });
  assert.equal(result.sent, 1);
  assert.match(set.sms.calls[0].body, /S-20261202-AB12CD34/);
  const [row] = await outbox(pool);
  assert.equal(row.quote_id, null, 'an order id is not a quotes.id');
});

suite('An investor enquiry goes only to people ticked for it, never to Telegram, and its SMS carries no name', async ({ db, pool }) => {
  await pool.query(`INSERT INTO notification_recipients (name, phone, locale, sms, events) VALUES
    ('Dispatcher', '+97699112233', 'mn', 1, DEFAULT),
    ('Owner', '+97688001122', 'mn', 1, '["investor_inquiry_received"]'::jsonb)`);
  const telegram = { configured: () => true, calls: [], send: async (m) => { telegram.calls.push(m); return { ok: true }; } };
  const set = adapters({ telegram });
  await notifyStaff(db, { ...env, TELEGRAM_BOT_TOKEN: 't', TELEGRAM_CHAT_ID: '-100123' }, 'investor_inquiry_received',
    { quoteId: 'I-20261202-AB12CD34', name: 'Бат-Эрдэнэ', phone: '+97699000000', notes: 'Confidential' }, { adapters: set });
  assert.deepEqual(set.sms.calls.map((call) => call.to), ['+97688001122']);
  assert.doesNotMatch(set.sms.calls[0].body, /Бат-Эрдэнэ|99000000/);
  assert.equal(telegram.calls.length, 0);
});
