// The quote lifecycle: the table in code, the table in the database, and the database trigger.
import test from 'node:test';
import assert from 'node:assert/strict';
import { testDatabaseUrl, createTestDatabase, insertQuote, statusOf } from './helpers/test-db.mjs';
import { canTransition, nextStatuses, quoteStatuses, quoteTransitions, transitionPairs, canReceiveQuote } from '../lib/quote-state.ts';

test('Only the listed moves exist, and each says who may make it', () => {
  assert.ok(canTransition('requested', 'in_review', 'dispatcher'));
  assert.ok(canTransition('quoted', 'approved', 'client'));
  assert.ok(canTransition('quoted', 'expired', 'system'));
  // A client cannot confirm, a dispatcher cannot answer for the client, nobody reopens a closed request.
  assert.equal(canTransition('approved', 'confirmed', 'client'), false);
  assert.equal(canTransition('quoted', 'approved', 'dispatcher'), false);
  assert.equal(canTransition('closed', 'requested', 'dispatcher'), false);
  assert.equal(canTransition('closed', 'closed', 'dispatcher'), false, 'closing twice is not a move');
  assert.equal(canTransition('completed', 'closed', 'dispatcher'), false);
  assert.ok(canTransition('confirmed', 'closed', 'dispatcher'), 'a dispatcher can cancel a confirmed booking (client brief 10.1)');
  assert.equal(canTransition('confirmed', 'closed', 'client'), false);
  assert.deepEqual(nextStatuses('completed'), []);
  assert.deepEqual(nextStatuses('closed'), []);
  for (const status of quoteStatuses) assert.ok(status in quoteTransitions, `${status} is missing from the table`);
  assert.ok(canReceiveQuote('in_review') && canReceiveQuote('quoted'));
  for (const status of ['requested', 'approved', 'declined', 'expired', 'confirmed', 'completed', 'closed']) {
    assert.equal(canReceiveQuote(status), false, `no new price while ${status}`);
  }
});

test('Every status can be reached from "requested", and only closed and completed are final', () => {
  const reached = new Set(['requested']);
  for (let round = 0; round < quoteStatuses.length; round += 1) for (const status of [...reached]) nextStatuses(status).forEach((next) => reached.add(next));
  assert.deepEqual([...reached].sort(), [...quoteStatuses].sort());
  const terminal = quoteStatuses.filter((status) => nextStatuses(status).length === 0);
  assert.deepEqual(terminal.sort(), ['closed', 'completed']);
});

test('The database table and trigger enforce exactly the table in code', { skip: !testDatabaseUrl && 'TEST_DATABASE_URL is not set' }, async () => {
  const env = await createTestDatabase();
  try {
    const stored = (await env.pool.query('SELECT from_status, to_status FROM quote_status_transitions')).rows
      .map((row) => `${row.from_status}>${row.to_status}`).sort();
    assert.deepEqual(stored, transitionPairs().map(([from, to]) => `${from}>${to}`).sort(), 'lib/quote-state.ts and migration 0010 disagree');

    // Every pair of statuses: the trigger accepts the allowed moves and refuses all the others.
    for (const from of quoteStatuses) {
      for (const to of quoteStatuses) {
        if (from === to) continue;
        const id = await insertQuote(env.pool, from);
        const allowed = nextStatuses(from).includes(to);
        let refused = false;
        try { await env.pool.query('UPDATE quotes SET status = $1 WHERE id = $2', [to, id]); } catch (error) {
          refused = true;
          assert.match(String(error.message), /cannot move from/, `${from} > ${to}: wrong error`);
        }
        assert.equal(refused, !allowed, `${from} > ${to} should be ${allowed ? 'allowed' : 'refused'} by the database`);
        assert.equal(await statusOf(env.pool, id), allowed ? to : from);
      }
    }
    // A deliberate repair is possible, but only by asking for it inside the same transaction.
    const id = await insertQuote(env.pool, 'closed');
    const client = await env.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query("SELECT set_config('app.allow_status_repair', 'on', true)");
      await client.query("UPDATE quotes SET status = 'requested' WHERE id = $1", [id]);
      await client.query('COMMIT');
    } finally { client.release(); }
    assert.equal(await statusOf(env.pool, id), 'requested');
    // Other columns are never blocked.
    await env.pool.query("UPDATE quotes SET name = 'Renamed' WHERE id = $1", [id]);
  } finally { await env.close(); }
});
