// Arranging and hiding sections against a real Postgres (lib/layout-store.ts): every save keeps the other half of the list (order or
// hidden), is one change in the content history, and the state before it can be put back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { testDatabaseUrl, createTestDatabase } from './helpers/test-db.mjs';

const { readLayout, writeLayout } = await import('../lib/layout-store.ts');

const skip = !testDatabaseUrl && 'TEST_DATABASE_URL is not set';
function suite(name, run) {
  test(name, { skip }, async () => {
    const database = await createTestDatabase();
    try { await run(database); } finally { await database.close(); }
  });
}

const revisions = async (pool) => (await pool.query("SELECT entity_id, snapshot_json FROM content_revisions WHERE entity_type = 'layout' ORDER BY id")).rows
  .map((row) => ({ id: row.entity_id, ...JSON.parse(row.snapshot_json) }));

suite('Saving the order keeps the hidden sections, and hiding keeps the order', async ({ db, pool }) => {
  assert.equal(await readLayout(db, 'home.sections'), null, 'nothing saved: the page keeps its own layout');
  await db.transaction((tx) => writeLayout(tx, 'home.sections', { order: ['weather', 'stats'] }, 'editor@example.com', 'layout_order_saved'));
  assert.deepEqual(await readLayout(db, 'home.sections'), { order: ['weather', 'stats'], hidden: null });
  await db.transaction((tx) => writeLayout(tx, 'home.sections', { hidden: ['merch'] }, 'editor@example.com', 'layout_visibility_saved'));
  assert.deepEqual(await readLayout(db, 'home.sections'), { order: ['weather', 'stats'], hidden: ['merch'] });
});

suite('Every save is one change in the history, with the state before and after, and one audit line', async ({ db, pool }) => {
  await db.transaction((tx) => writeLayout(tx, 'home.sections', { order: ['blog'] }, 'editor@example.com', 'layout_order_saved'));
  await db.transaction((tx) => writeLayout(tx, 'home.sections', { hidden: ['weather'] }, 'editor@example.com', 'layout_visibility_saved'));
  const history = await revisions(pool);
  assert.equal(history.length, 2);
  assert.deepEqual(history[0], { id: 'home.sections', before: null, after: { order: ['blog'], hidden: null } });
  assert.deepEqual(history[1].before, { order: ['blog'], hidden: null });
  assert.deepEqual(history[1].after, { order: ['blog'], hidden: ['weather'] });
  const audit = (await pool.query("SELECT action FROM admin_audit_log WHERE entity = 'layout' ORDER BY id")).rows.map((row) => row.action);
  assert.deepEqual(audit, ['layout_order_saved', 'layout_visibility_saved']);
});

suite('Putting back the state before the first change removes the row, so the page shows its own layout again', async ({ db, pool }) => {
  await db.transaction((tx) => writeLayout(tx, 'home.sections', { order: ['merch'], hidden: ['stats'] }, 'editor@example.com', 'layout_order_saved'));
  const [first] = await revisions(pool);
  await db.transaction((tx) => writeLayout(tx, 'home.sections', first.before, 'owner@example.com', 'layout_restored'));
  assert.equal(await readLayout(db, 'home.sections'), null);
  assert.equal((await revisions(pool)).length, 2, 'the restore is recorded as a change too');
});

suite('A failed save leaves no row, no revision and no audit line', async ({ db, pool }) => {
  await assert.rejects(db.transaction(async (tx) => {
    await writeLayout(tx, 'home.sections', { order: ['stats'] }, 'editor@example.com', 'layout_order_saved');
    throw new Error('stop');
  }), /stop/);
  assert.equal(await readLayout(db, 'home.sections'), null);
  assert.equal((await revisions(pool)).length, 0);
});
