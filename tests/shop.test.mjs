// The shop's cart and pricing rules, and the contact-phone list. No database needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import './helpers/ts-resolve.mjs';

const { cleanCart, priceCart, maxQuantity, inStock, priceLabel, MAX_LINE_QTY } = await import('../lib/shop-types.ts');
const { contactPhones } = await import('../lib/phone.ts');

const product = (over = {}) => ({
  id: 'p1', slug: 'hat', name: { mn: 'a', en: 'a' }, description: { mn: '', en: '' }, imageKey: '', priceMinor: 5000, currency: 'MNT',
  stock: null, variants: [], published: true, placeholder: false, sortOrder: 1, ...over,
});

test('A cart read from storage is cleaned: bad lines dropped, duplicates merged, quantities capped', () => {
  const cart = cleanCart([
    { productId: 'p1', variant: '', qty: 2 },
    { productId: 'p1', variant: '', qty: 3 },
    { productId: 'p1', variant: 'red', qty: 1 },
    { productId: '<script>', variant: '', qty: 1 },
    { productId: 'p2', variant: '', qty: 0 },
    { productId: 'p3', variant: '', qty: 'many' },
    { productId: 'p4', variant: '', qty: 999 },
    null,
  ]);
  assert.deepEqual(cart, [
    { productId: 'p1', variant: '', qty: 5 },
    { productId: 'p1', variant: 'red', qty: 1 },
    { productId: 'p4', variant: '', qty: MAX_LINE_QTY },
  ]);
  assert.deepEqual(cleanCart('nonsense'), []);
});

test('Prices come from the products: a total is the sum of the priced lines', () => {
  const totals = priceCart([{ productId: 'p1', variant: '', qty: 3 }], [product()]);
  assert.equal(totals.totalMinor, 15000);
  assert.equal(totals.priceToConfirm, false);
  assert.equal(totals.lines[0].lineMinor, 15000);
});

test('A product without a price is "price on request": no invented total, and the team confirms the price', () => {
  const totals = priceCart([{ productId: 'p1', variant: '', qty: 1 }], [product({ priceMinor: null })]);
  assert.equal(totals.totalMinor, null);
  assert.equal(totals.priceToConfirm, true);
  assert.equal(priceLabel(product({ priceMinor: null }), 'en'), 'Price on request');
  assert.equal(priceLabel(product({ priceMinor: null }), 'mn'), 'Үнийг лавлана уу');
});

test('Lines for unpublished, missing or unknown-option products are dropped, never priced', () => {
  const products = [product(), product({ id: 'p2', published: false }), product({ id: 'p3', variants: [{ id: 'red', label: { mn: 'r', en: 'r' } }] })];
  const totals = priceCart([
    { productId: 'p2', variant: '', qty: 1 },
    { productId: 'gone', variant: '', qty: 1 },
    { productId: 'p3', variant: 'blue', qty: 1 },
    { productId: 'p3', variant: 'red', qty: 1 },
  ], products);
  assert.deepEqual(totals.lines.map((line) => `${line.line.productId}/${line.line.variant}`), ['p3/red']);
});

test('Tracked stock limits the quantity; untracked stock only has the per-line limit', () => {
  assert.equal(maxQuantity({ stock: null }), MAX_LINE_QTY);
  assert.equal(maxQuantity({ stock: 3 }), 3);
  assert.equal(maxQuantity({ stock: 500 }), MAX_LINE_QTY);
  assert.equal(inStock({ stock: 0 }), false);
  assert.equal(inStock({ stock: null }), true);
  const totals = priceCart([{ productId: 'p1', variant: '', qty: 10 }], [product({ stock: 4 })]);
  assert.equal(totals.lines[0].line.qty, 4);
  assert.equal(priceCart([{ productId: 'p1', variant: '', qty: 1 }], [product({ stock: 0 })]).lines.length, 0);
});

test('Products in different currencies cannot be added up', () => {
  const totals = priceCart([{ productId: 'p1', variant: '', qty: 1 }, { productId: 'p2', variant: '', qty: 1 }], [product(), product({ id: 'p2', currency: 'USD' })]);
  assert.equal(totals.mixedCurrency, true);
});

test('Several contact numbers in one field become separate tel: links', () => {
  assert.deepEqual(contactPhones('+976 7272 5598, +976 7272 5499'), [
    { label: '+976 7272 5598', href: 'tel:+97672725598' },
    { label: '+976 7272 5499', href: 'tel:+97672725499' },
  ]);
  assert.deepEqual(contactPhones('7272 5598 / 7272 5499').map((item) => item.href), ['tel:72725598', 'tel:72725499']);
  assert.deepEqual(contactPhones(''), []);
  assert.deepEqual(contactPhones(undefined), []);
});
