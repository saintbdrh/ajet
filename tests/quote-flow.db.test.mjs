// The quote flow's edge cases, run against a real Postgres (lib/quote-workflow.ts).
// Each test is one risk found in the audit: reused links, double clicks, expiry, newer revisions,
// two people acting at once, and an offer email sent while the request changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import {
  testDatabaseUrl, createTestDatabase, insertQuote, insertRevision, statusOf, historyOf, revisionStatuses,
} from './helpers/test-db.mjs';
// Dynamic, so the resolver hook registered by the helper above is active when the library loads.
const {
  applyDispatcherAction, createRevisionDraft, discardDraft, expireDueQuotes, finalizeRevision, recordClientDecision, viewQuoteByToken,
} = await import('../lib/quote-workflow.ts');

const skip = !testDatabaseUrl && 'TEST_DATABASE_URL is not set';
const tally = (outcomes) => outcomes.reduce((counts, outcome) => ({ ...counts, [outcome.kind]: (counts[outcome.kind] ?? 0) + 1 }), {});
const hash = (token) => createHash('sha256').update(token).digest('hex');
const tomorrow = () => new Date(Date.now() + 864e5);
const draftFor = (db, quoteId, token = randomUUID()) => createRevisionDraft(db, {
  quoteId, amountMinor: 900000, currency: 'MNT', terms: 'Terms', expiresAt: tomorrow(), tokenHash: hash(token), actor: 'ops@example.com',
});

function suite(name, run) {
  test(name, { skip }, async () => {
    const env = await createTestDatabase();
    try { await run(env); } finally { await env.close(); }
  });
}

suite('A link works once: twelve simultaneous clicks record one answer', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'quoted');
  const token = await insertRevision(pool, id, 1, 'sent');
  const outcomes = await Promise.all(Array.from({ length: 12 }, () => recordClientDecision(db, token, 'approve')));
  assert.deepEqual(tally(outcomes), { recorded: 1, answered: 11 });
  assert.equal(await statusOf(pool, id), 'approved');
  assert.equal(await revisionStatuses(pool, id), '1:approved');
  assert.deepEqual(await historyOf(pool, id), [{ from_status: 'quoted', to_status: 'approved', actor: 'client' }], 'exactly one history row');
  // Using the link again, in either direction, changes nothing.
  assert.equal((await recordClientDecision(db, token, 'decline')).kind, 'answered');
  assert.equal((await recordClientDecision(db, token, 'approve')).kind, 'answered');
  assert.equal(await statusOf(pool, id), 'approved');
});

suite('Approve and decline at the same moment: one wins, the other is told it was answered', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'quoted');
  const token = await insertRevision(pool, id, 1, 'sent');
  const outcomes = await Promise.all([...Array(6).fill('approve'), ...Array(6).fill('decline')].map((action) => recordClientDecision(db, token, action)));
  assert.deepEqual(tally(outcomes), { recorded: 1, answered: 11 });
  const winner = outcomes.find((outcome) => outcome.kind === 'recorded').status;
  assert.equal(await statusOf(pool, id), winner);
  assert.equal(await revisionStatuses(pool, id), `1:${winner}`);
  assert.equal((await historyOf(pool, id)).length, 1);
});

suite('An expired link is refused, even when it expires between opening the page and clicking', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'quoted');
  const token = await insertRevision(pool, id, 1, 'sent', { expires: "now() + interval '800 milliseconds'" });
  assert.equal((await viewQuoteByToken(db, token)).kind, 'found');
  await new Promise((resolve) => setTimeout(resolve, 1200));
  assert.equal((await recordClientDecision(db, token, 'approve')).kind, 'expired');
  assert.equal(await statusOf(pool, id), 'expired');
  assert.equal(await revisionStatuses(pool, id), '1:expired');
  assert.deepEqual(await historyOf(pool, id), [{ from_status: 'quoted', to_status: 'expired', actor: 'system' }]);
  // Opening it again is also "expired", and writes nothing more.
  assert.equal((await viewQuoteByToken(db, token)).kind, 'expired');
  assert.equal((await historyOf(pool, id)).length, 1);
});

suite('Opening an expired link records the expiry once, even when many people open it', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'quoted');
  const token = await insertRevision(pool, id, 1, 'sent', { expires: "now() - interval '1 minute'" });
  const results = await Promise.all(Array.from({ length: 8 }, () => viewQuoteByToken(db, token)));
  assert.ok(results.every((result) => result.kind === 'expired'));
  assert.equal((await historyOf(pool, id)).length, 1);
});

suite('An older link stops working once a newer revision is open', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'quoted');
  const oldToken = await insertRevision(pool, id, 1, 'superseded');
  const newToken = await insertRevision(pool, id, 2, 'sent');
  assert.equal((await recordClientDecision(db, oldToken, 'approve')).kind, 'answered');
  assert.equal(await statusOf(pool, id), 'quoted', 'the old link changed nothing');
  assert.equal((await recordClientDecision(db, newToken, 'approve')).kind, 'recorded');
  assert.equal(await revisionStatuses(pool, id), '1:superseded,2:approved');
});

suite('A draft revision cannot be answered, and wrong or malformed tokens are just "invalid"', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'quoted');
  const draftToken = await insertRevision(pool, id, 1, 'draft');
  assert.equal((await recordClientDecision(db, draftToken, 'approve')).kind, 'answered');
  assert.equal(await statusOf(pool, id), 'quoted');
  for (const token of [randomUUID() + randomUUID(), '', 'x', hash('anything')]) {
    assert.equal((await recordClientDecision(db, token, 'approve')).kind, 'invalid');
    assert.equal((await viewQuoteByToken(db, token)).kind, 'invalid');
  }
});

suite('A link cannot answer after the request was closed by staff', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'quoted');
  const token = await insertRevision(pool, id, 1, 'sent');
  assert.equal((await applyDispatcherAction(db, { action: 'close', id, note: 'client phoned' }, 'ops@example.com')).kind, 'applied');
  assert.equal((await recordClientDecision(db, token, 'approve')).kind, 'answered');
  assert.equal(await statusOf(pool, id), 'closed');
});

suite('Two dispatchers sending an offer at the same time get different revision numbers', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'in_review');
  const drafts = await Promise.all([draftFor(db, id), draftFor(db, id), draftFor(db, id)]);
  assert.ok(drafts.every((item) => item.kind === 'created'));
  assert.deepEqual(drafts.map((item) => item.revision).sort(), [1, 2, 3]);
  // Sent one after another, only the last stays open.
  for (const item of drafts) await finalizeRevision(db, { quoteId: id, revisionId: item.revisionId, revision: item.revision, actor: 'ops@example.com' });
  assert.equal(await statusOf(pool, id), 'quoted');
  const open = (await revisionStatuses(pool, id)).split(',').filter((entry) => entry.endsWith(':sent'));
  assert.equal(open.length, 1, 'exactly one open offer');
});

suite('The client answers the old offer while a new offer email is being sent', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'quoted');
  const oldToken = await insertRevision(pool, id, 1, 'sent');
  const draft = await draftFor(db, id, 'new-link-token');
  assert.equal(draft.kind, 'created');
  // While the dispatcher's email is in flight, the client approves revision 1.
  assert.equal((await recordClientDecision(db, oldToken, 'approve')).kind, 'recorded');
  const finalized = await finalizeRevision(db, { quoteId: id, revisionId: draft.revisionId, revision: draft.revision, actor: 'ops@example.com' });
  assert.deepEqual(finalized, { kind: 'request_changed', status: 'approved' });
  // The request is exactly as the client left it, and the new email's link is dead.
  assert.equal(await statusOf(pool, id), 'approved');
  assert.equal(await revisionStatuses(pool, id), '1:approved,2:superseded');
});

suite('A failed offer email leaves no trace: the draft is removed and the number is free', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'in_review');
  const draft = await draftFor(db, id, 't1');
  await discardDraft(db, draft.revisionId);
  assert.equal(await revisionStatuses(pool, id), '');
  assert.equal(await statusOf(pool, id), 'in_review');
  const again = await draftFor(db, id, 't2');
  assert.equal(again.revision, 1);
});

suite('A price can only be sent while the request is in review or has an open offer', async ({ db, pool }) => {
  for (const status of ['requested', 'approved', 'declined', 'expired', 'confirmed', 'completed', 'closed']) {
    const id = await insertQuote(pool, status);
    assert.deepEqual(await draftFor(db, id), { kind: 'not_open', status }, `no offer while ${status}`);
    assert.equal(await revisionStatuses(pool, id), '');
  }
  const noEmail = await insertQuote(pool, 'in_review', { email: '' });
  assert.equal((await draftFor(db, noEmail)).kind, 'no_email');
  assert.equal((await draftFor(db, 'Q-NOPE')).kind, 'not_found');
});

suite('The database allows only one open offer per request', async ({ pool }) => {
  const id = await insertQuote(pool, 'quoted');
  await insertRevision(pool, id, 1, 'sent');
  await assert.rejects(insertRevision(pool, id, 2, 'sent'), /quote_revisions_one_open_offer_idx|duplicate key/);
});

suite('Staff actions follow the lifecycle and never write a "closed to closed" row', async ({ db, pool }) => {
  const id = await insertQuote(pool, 'requested');
  assert.equal((await applyDispatcherAction(db, { action: 'review', id, note: '' }, 'ops@example.com')).kind, 'applied');
  assert.equal((await applyDispatcherAction(db, { action: 'review', id, note: '' }, 'ops@example.com')).kind, 'not_allowed', 'only new requests enter review');
  const two = await Promise.all([1, 2].map(() => applyDispatcherAction(db, { action: 'close', id, note: 'duplicate' }, 'ops@example.com')));
  assert.deepEqual(tally(two), { applied: 1, not_allowed: 1 }, 'two people closing at once: one wins');
  assert.equal(await statusOf(pool, id), 'closed');
  assert.deepEqual((await historyOf(pool, id)).map((row) => `${row.from_status}>${row.to_status}`), ['requested>in_review', 'in_review>closed']);
  assert.equal((await applyDispatcherAction(db, { action: 'close', id, note: '' }, 'ops@example.com')).kind, 'not_allowed');
  assert.equal((await historyOf(pool, id)).length, 2, 'closing again writes nothing');
  assert.equal((await applyDispatcherAction(db, { action: 'close', id: 'Q-MISSING', note: '' }, 'ops@example.com')).kind, 'not_found');
});

suite('Confirming needs a client-approved request and, for a flight, a suitable verified aircraft', async ({ db, pool }) => {
  await pool.query("INSERT INTO aircraft (id, name, seats, is_placeholder, is_published, specifications_verified) VALUES ('ok-8', 'Test Eight', 8, 0, 1, 1), ('small-1', 'Test One', 1, 0, 1, 1), ('unverified', 'Test Unverified', 8, 0, 1, 0)");
  const confirm = (id, aircraftId) => applyDispatcherAction(db, { action: 'confirm', id, aircraftId, note: 'checked crew and weather' }, 'ops@example.com');

  const notApproved = await insertQuote(pool, 'quoted');
  assert.equal((await confirm(notApproved, 'ok-8')).kind, 'not_allowed');
  assert.equal(await statusOf(pool, notApproved), 'quoted');

  const id = await insertQuote(pool, 'approved', { passengers: 4 });
  assert.equal((await confirm(id)).kind, 'aircraft_required');
  assert.equal((await confirm(id, 'unverified')).kind, 'aircraft_unsuitable');
  assert.equal((await confirm(id, 'small-1')).kind, 'aircraft_unsuitable', 'too few seats');
  assert.equal((await confirm(id, 'no-such')).kind, 'aircraft_unsuitable');
  assert.equal(await statusOf(pool, id), 'approved', 'a refused confirmation changes nothing');
  const done = await confirm(id, 'ok-8');
  assert.equal(done.kind, 'applied');
  assert.equal(done.status, 'confirmed');
  const row = (await pool.query('SELECT assigned_aircraft_id, operational_approved_by FROM quotes WHERE id = $1', [id])).rows[0];
  assert.deepEqual(row, { assigned_aircraft_id: 'ok-8', operational_approved_by: 'ops@example.com' });
  assert.equal((await confirm(id, 'ok-8')).kind, 'not_allowed', 'cannot be confirmed twice');
  // A dispatcher can cancel a confirmed booking (client brief 10.1); a cancelled one cannot be closed again.
  assert.equal((await applyDispatcherAction(db, { action: 'close', id, note: 'client cancelled' }, 'ops@example.com')).kind, 'applied');
  assert.equal((await applyDispatcherAction(db, { action: 'close', id, note: '' }, 'ops@example.com')).kind, 'not_allowed');

  // A service that is not a flight needs no aircraft.
  const catering = await insertQuote(pool, 'approved', { service: 'catering' });
  assert.equal((await confirm(catering)).kind, 'applied');
});

suite('Sweeping expired offers closes each once, whatever the order', async ({ db, pool }) => {
  const due = await insertQuote(pool, 'quoted');
  await insertRevision(pool, due, 1, 'sent', { expires: "now() - interval '1 hour'" });
  const open = await insertQuote(pool, 'quoted');
  await insertRevision(pool, open, 1, 'sent');
  const counts = await Promise.all([expireDueQuotes(db), expireDueQuotes(db)]);
  assert.equal(counts[0] + counts[1], 1);
  assert.equal(await statusOf(pool, due), 'expired');
  assert.equal(await statusOf(pool, open), 'quoted');
  assert.equal((await historyOf(pool, due)).length, 1);
});
