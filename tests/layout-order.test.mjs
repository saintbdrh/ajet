// Reordering cards and sections: how a saved order is applied, and what happens when the page changes later.
import test from 'node:test';
import assert from 'node:assert/strict';
import './helpers/ts-resolve.mjs';

const { applyOrder, normalizeOrder, moveItem, sameOrder, isLayoutScope, isItemId, layoutScopes, homeSectionIds, effectiveHidden } = await import('../lib/layout-order.ts');

const cards = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
const ids = (items) => items.map((item) => item.id).join('');
const idOf = (item) => item.id;

test('A saved order arranges the cards; no saved order leaves the page as it is', () => {
  assert.equal(ids(applyOrder(cards, ['c', 'a', 'd', 'b'], idOf)), 'cadb');
  assert.equal(ids(applyOrder(cards, undefined, idOf)), 'abcd');
  assert.equal(ids(applyOrder(cards, [], idOf)), 'abcd');
  assert.equal(ids(cards), 'abcd', 'the original list is never changed');
});

test('A card added later keeps its default place after the listed ones, and a removed card is ignored', () => {
  // The order was saved when only a, b, c existed; d is new.
  assert.equal(ids(applyOrder(cards, ['c', 'a', 'b'], idOf)), 'cabd');
  // A saved order that mentions a card that no longer exists.
  assert.equal(ids(applyOrder(cards, ['gone', 'b', 'a'], idOf)), 'bacd');
  // A partial order: only the listed cards move to the front.
  assert.equal(ids(applyOrder(cards, ['d'], idOf)), 'dabc');
});

test('Moving a card changes only its place', () => {
  assert.deepEqual(moveItem(['a', 'b', 'c', 'd'], 'a', 2), ['b', 'c', 'a', 'd']);
  assert.deepEqual(moveItem(['a', 'b', 'c', 'd'], 'd', 0), ['d', 'a', 'b', 'c']);
  assert.deepEqual(moveItem(['a', 'b', 'c'], 'b', 99), ['a', 'c', 'b'], 'past the end clamps');
  assert.deepEqual(moveItem(['a', 'b', 'c'], 'b', -5), ['b', 'a', 'c'], 'before the start clamps');
  assert.deepEqual(moveItem(['a', 'b'], 'x', 0), ['a', 'b'], 'an unknown card changes nothing');
  assert.ok(sameOrder(['a', 'b'], ['a', 'b']) && !sameOrder(['a', 'b'], ['b', 'a']) && !sameOrder(['a'], ['a', 'b']));
});

test('Only known lists and plain ids are accepted from the browser', () => {
  assert.ok(isLayoutScope('services.cards'));
  assert.ok(isLayoutScope('home.sections'));
  assert.equal(isLayoutScope('home.ways'), false, 'the removed home sections (December 2026) are no longer a scope');
  for (const bad of ['home', 'home.ways ', '../etc', '', 'admin.users', 42, null, undefined]) assert.equal(isLayoutScope(bad), false, String(bad));
  assert.ok(layoutScopes.every((scope) => /^[a-z]+(\.[a-z]+)+$/.test(scope)), 'scopes match the database constraint');
  for (const good of ['charter', 'why1', 'journey-2', 'a']) assert.ok(isItemId(good), good);
  for (const bad of ['', 'Charter', '-x', 'a b', 'a'.repeat(41), '<script>', "x'--", 7, null]) assert.equal(isItemId(bad), false, String(bad));
  assert.deepEqual(normalizeOrder(['a', 'b', 'a', '<x>', 3, 'c']), ['a', 'b', 'c'], 'duplicates and invalid ids are dropped');
});

test('Hidden items are left out and come back when shown again', () => {
  assert.equal(ids(applyOrder(cards, ['c', 'a'], idOf, ['a'])), 'cbd', 'a hidden item is left out of its saved place');
  assert.equal(ids(applyOrder(cards, undefined, idOf, ['b', 'd'])), 'ac', 'hiding works without a saved order');
  assert.equal(ids(applyOrder(cards, ['c', 'a'], idOf, ['x'])), 'cabd', 'an unknown id hides nothing');
  assert.equal(ids(applyOrder(cards, ['c', 'a'], idOf, [])), 'cabd', 'nothing hidden keeps every item');
  assert.equal(cards.length, 4, 'the page list itself is not changed');
});

test('The home page sections are plain ids, and nothing is hidden until an editor hides it', () => {
  assert.ok(homeSectionIds.every(isItemId), 'every section id fits the saved-order rules');
  assert.equal(new Set(homeSectionIds).size, homeSectionIds.length, 'no section id twice');
  assert.deepEqual(effectiveHidden({}), {}, 'with no choice saved, every section shows');
  assert.deepEqual(effectiveHidden({ 'home.sections': [] }), {}, 'showing everything again leaves nothing hidden');
  assert.deepEqual(effectiveHidden({ 'home.sections': ['merch'] }), { 'home.sections': ['merch'] });
  const sections = homeSectionIds.map((id) => ({ id }));
  assert.deepEqual(applyOrder(sections, ['weather', 'stats'], idOf, ['blog']).map(idOf).slice(0, 3), ['weather', 'stats', 'fleet']);
});
