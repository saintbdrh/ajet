// The helicopter schedule against a real Postgres (lib/availability.ts, the confirm step of lib/quote-workflow.ts, migration 0028):
// a confirmed flight holds its helicopter, an overlapping confirmation is refused (also when two dispatchers confirm at once), a
// fully booked day is reported unavailable, and cancelling the booking frees the time again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { testDatabaseUrl, createTestDatabase, insertQuote } from './helpers/test-db.mjs';
// Dynamic, so the resolver hook registered by the helper above is active when the library loads.
const { applyDispatcherAction } = await import('../lib/quote-workflow.ts');
const { unavailableDays, scheduleConflicts } = await import('../lib/availability.ts');

const skip = !testDatabaseUrl && 'TEST_DATABASE_URL is not set';
const DAY = '2099-01-01';

function suite(name, run) {
  test(name, { skip }, async () => {
    const env = await createTestDatabase();
    try {
      await env.pool.query("INSERT INTO aircraft (id, name, seats, is_placeholder, is_published, specifications_verified) VALUES ('heli-a', 'Heli A', 8, 0, 1, 1)");
      await run(env);
    } finally { await env.close(); }
  });
}
const confirm = (db, id, startTime, endTime, aircraftId = 'heli-a') =>
  applyDispatcherAction(db, { action: 'confirm', id, aircraftId, note: 'checked crew and weather', startTime, endDate: DAY, endTime }, 'ops@example.com');

suite('A confirmed flight holds its helicopter; an overlapping one is refused, a later one fits', async ({ db, pool }) => {
  const first = await insertQuote(pool, 'approved');
  const clash = await insertQuote(pool, 'approved');
  assert.equal((await confirm(db, first, '09:00', '12:00')).kind, 'applied');
  const row = (await pool.query('SELECT booked_from, booked_until FROM quotes WHERE id = $1', [first])).rows[0];
  assert.equal(new Date(row.booked_from).toISOString(), '2099-01-01T01:00:00.000Z', '09:00 Ulaanbaatar time');
  assert.equal(new Date(row.booked_until).toISOString(), '2099-01-01T04:00:00.000Z');

  const refused = await confirm(db, clash, '11:00', '13:00');
  assert.equal(refused.kind, 'schedule_conflict');
  assert.equal(refused.conflicts[0].id, first);
  assert.equal((await pool.query('SELECT status FROM quotes WHERE id = $1', [clash])).rows[0].status, 'approved', 'a refused confirmation changes nothing');
  assert.equal((await confirm(db, clash, '12:00', '14:00')).kind, 'applied', 'back-to-back flights fit');
  assert.equal((await confirm(db, await insertQuote(pool, 'approved'), '13:00', '12:00')).kind, 'schedule_invalid');
});

suite('Two dispatchers confirming the same time at once: one wins', async ({ db, pool }) => {
  const ids = await Promise.all([insertQuote(pool, 'approved'), insertQuote(pool, 'approved')]);
  const outcomes = await Promise.all(ids.map((id) => confirm(db, id, '10:00', '11:00')));
  assert.deepEqual(outcomes.map((outcome) => outcome.kind).sort(), ['applied', 'schedule_conflict']);
});

suite('Blocks and bookings fill a day; cancelling frees it', async ({ db, pool }) => {
  assert.deepEqual(await unavailableDays(db, DAY, '2099-01-02'), []);
  const id = await insertQuote(pool, 'approved');
  assert.equal((await confirm(db, id, '09:00', '10:00')).kind, 'applied');
  assert.deepEqual(await unavailableDays(db, DAY, '2099-01-02'), [DAY], 'the only helicopter is booked that day');

  assert.equal((await applyDispatcherAction(db, { action: 'close', id, note: 'client cancelled' }, 'ops@example.com')).kind, 'applied');
  assert.deepEqual(await unavailableDays(db, DAY, '2099-01-02'), [], 'cancelling frees the day');

  // Maintenance on the helicopter blocks the time, and a confirmation inside it is refused.
  await pool.query("INSERT INTO aircraft_blocks (id, aircraft_id, kind, starts_at, ends_at) VALUES ('B-MAINT001', 'heli-a', 'maintenance', '2099-01-02 07:00+08', '2099-01-02 19:00+08')");
  assert.deepEqual(await unavailableDays(db, DAY, '2099-01-02'), ['2099-01-02']);
  const conflicts = await scheduleConflicts(db, 'heli-a', '2099-01-02T02:00:00Z', '2099-01-02T03:00:00Z');
  assert.deepEqual(conflicts.map((item) => item.kind), ['maintenance']);
});

// Two helicopters of 8 seats (migration 0032): up to 8 people take one helicopter, 9 to 16 take both.
suite('A group of 9 to 16 needs and books both helicopters; a day with one free helicopter stays open for small groups only', async ({ db, pool }) => {
  await pool.query("INSERT INTO aircraft (id, name, seats, is_placeholder, is_published, specifications_verified) VALUES ('heli-b', 'Heli B', 8, 0, 1, 1)");
  const group = await insertQuote(pool, 'approved', { passengers: 12 });
  const big = (secondAircraftId) => applyDispatcherAction(db, { action: 'confirm', id: group, aircraftId: 'heli-a', secondAircraftId, note: 'checked crew and weather', startTime: '09:00', endDate: DAY, endTime: '12:00' }, 'ops@example.com');
  assert.equal((await big(undefined)).kind, 'second_aircraft_required');
  assert.equal((await big('heli-a')).kind, 'second_aircraft_required', 'the same helicopter twice is not two');

  // One small flight on heli-b: the day is still open for up to 8 people (heli-a free), but full for a group of 9 or more.
  const small = await insertQuote(pool, 'approved', { passengers: 3 });
  assert.equal((await confirm(db, small, '14:00', '15:00', 'heli-b')).kind, 'applied');
  assert.deepEqual(await unavailableDays(db, DAY, DAY, 1), []);
  assert.deepEqual(await unavailableDays(db, DAY, DAY, 2), [DAY]);

  // The group still fits in the morning: both helicopters are free 09:00–12:00.
  assert.equal((await big('heli-b')).kind, 'applied');
  const row = (await pool.query('SELECT assigned_aircraft_id, second_aircraft_id FROM quotes WHERE id = $1', [group])).rows[0];
  assert.deepEqual(row, { assigned_aircraft_id: 'heli-a', second_aircraft_id: 'heli-b' });
  assert.deepEqual(await unavailableDays(db, DAY, DAY, 1), [DAY], 'both helicopters are now taken that day');

  // The second helicopter is held too: nothing else can be confirmed on heli-b at that time.
  const later = await insertQuote(pool, 'approved', { passengers: 2 });
  const refused = await confirm(db, later, '10:00', '11:00', 'heli-b');
  assert.equal(refused.kind, 'schedule_conflict');
  assert.equal(refused.conflicts[0].id, group);
});
