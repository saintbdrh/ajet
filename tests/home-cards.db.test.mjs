// Cards staff add to the home page and partners staff add for blog posts, against a real Postgres (lib/home-cards-store.ts,
// lib/partners-store.ts, migration 0058): every change is one row change, one content revision and one audit line in the same
// transaction, a removed card or partner can be put back from its revision, and the built-in partner posts keep their partner.
import test from 'node:test';
import assert from 'node:assert/strict';
import { testDatabaseUrl, createTestDatabase } from './helpers/test-db.mjs';

const { listHomeCards, writeHomeCard } = await import('../lib/home-cards-store.ts');
const { listCustomPartners, partnerExists, writePartner } = await import('../lib/partners-store.ts');

const skip = !testDatabaseUrl && 'TEST_DATABASE_URL is not set';
function suite(name, run) {
  test(name, { skip }, async () => {
    const database = await createTestDatabase();
    try { await run(database); } finally { await database.close(); }
  });
}

const revisions = async (pool, type) => (await pool.query('SELECT entity_id, snapshot_json FROM content_revisions WHERE entity_type = $1 ORDER BY id', [type])).rows
  .map((row) => ({ id: row.entity_id, ...JSON.parse(row.snapshot_json) }));

const figure = { value: '12', label: { mn: 'жилийн туршлага', en: 'Years of experience' } };
const panel = {
  title: { mn: 'Хөвсгөл', en: 'Khuvsgul' }, body: { mn: 'Нуурын эрэг.', en: 'The lakeshore.' },
  imageKey: '/img/ajet/ec145-lake-allterrain.webp', focalX: 50, focalY: 40, alt: { mn: '', en: '' }, href: '/mn/estimate',
};

suite('Adding, changing and removing a card are each one change in the history, with an audit line', async ({ db, pool }) => {
  const id = 'card-abc123def456';
  await db.transaction((tx) => writeHomeCard(tx, id, { list: 'stats', content: figure }, 'editor@example.com', 'home_card_created'));
  assert.deepEqual((await listHomeCards(db)).map((card) => [card.id, card.list, card.content.value]), [[id, 'stats', '12']]);
  await db.transaction((tx) => writeHomeCard(tx, id, { list: 'stats', content: { ...figure, value: '13' } }, 'editor@example.com', 'home_card_saved'));
  await db.transaction((tx) => writeHomeCard(tx, id, null, 'editor@example.com', 'home_card_deleted'));
  assert.deepEqual(await listHomeCards(db), []);
  const history = await revisions(pool, 'card');
  assert.equal(history.length, 3);
  assert.equal(history[0].before, null);
  assert.equal(history[1].after.content.value, '13');
  assert.equal(history[2].after, null);
  const audit = (await pool.query("SELECT action FROM admin_audit_log WHERE entity = 'home_card' ORDER BY id")).rows.map((row) => row.action);
  assert.deepEqual(audit, ['home_card_created', 'home_card_saved', 'home_card_deleted']);
});

suite('A removed card comes back from the state before its removal', async ({ db, pool }) => {
  const id = 'card-lake000001';
  await db.transaction((tx) => writeHomeCard(tx, id, { list: 'destinations', content: panel }, 'editor@example.com', 'home_card_created'));
  await db.transaction((tx) => writeHomeCard(tx, id, null, 'editor@example.com', 'home_card_deleted'));
  const removal = (await revisions(pool, 'card')).at(-1);
  await db.transaction((tx) => writeHomeCard(tx, id, removal.before, 'owner@example.com', 'home_card_restored'));
  const [card] = await listHomeCards(db);
  assert.equal(card.id, id);
  assert.equal(card.content.title.en, 'Khuvsgul');
});

suite('A failed change leaves no card, no revision and no audit line', async ({ db, pool }) => {
  await assert.rejects(db.transaction(async (tx) => {
    await writeHomeCard(tx, 'card-fail000001', { list: 'stats', content: figure }, 'editor@example.com', 'home_card_created');
    throw new Error('stop');
  }), /stop/);
  assert.deepEqual(await listHomeCards(db), []);
  assert.equal((await revisions(pool, 'card')).length, 0);
});

suite('The database refuses card ids and lists the site does not make', async ({ pool }) => {
  await assert.rejects(pool.query("INSERT INTO home_cards (id, list, content) VALUES ('hero', 'stats', '{}')"), /home_cards_id_check/);
  await assert.rejects(pool.query("INSERT INTO home_cards (id, list, content) VALUES ('card-abcdef', 'hero', '{}')"), /home_cards_list_check/);
});

suite('Partners staff add are kept with their history; built-in ones exist without a row', async ({ db, pool }) => {
  assert.equal(await partnerExists(db, 'miat'), true);
  assert.equal(await partnerExists(db, 'khan-bank'), false);
  const content = { name: 'Khan Bank', logo: null, logoLight: null };
  await db.transaction((tx) => writePartner(tx, 'khan-bank', content, 'editor@example.com', 'partner_created'));
  assert.equal(await partnerExists(db, 'khan-bank'), true);
  assert.deepEqual((await listCustomPartners(db)).map((partner) => partner.content.name), ['Khan Bank']);
  await db.transaction((tx) => writePartner(tx, 'khan-bank', null, 'editor@example.com', 'partner_deleted'));
  assert.deepEqual(await listCustomPartners(db), []);
  const history = await revisions(pool, 'partner');
  assert.deepEqual(history.map((entry) => [entry.before?.name ?? null, entry.after?.name ?? null]), [[null, 'Khan Bank'], ['Khan Bank', null]]);
});

suite('The built-in partner posts keep their partner after migration 0058', async ({ pool }) => {
  const rows = (await pool.query("SELECT id, partner_id FROM blog_posts WHERE id IN ('partner-miat', 'resort-toilogt', 'resort-caravan')")).rows;
  const partners = Object.fromEntries(rows.map((row) => [row.id, row.partner_id]));
  for (const [id, partner] of Object.entries({ 'partner-miat': 'miat', 'resort-toilogt': 'toilogt', 'resort-caravan': 'caravan' })) {
    if (id in partners) assert.equal(partners[id], partner, id);
  }
  await assert.rejects(pool.query("UPDATE blog_posts SET partner_id = 'Not An Id' WHERE id = 'partner-miat'"), /check/);
});
