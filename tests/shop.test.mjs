// The shop's price and stock labels, and the contact-phone list. No database needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import './helpers/ts-resolve.mjs';

const { inStock, priceLabel } = await import('../lib/shop-types.ts');
const { contactPhones } = await import('../lib/phone.ts');

test('A product shows its price, or "price on request" when it has none', () => {
  assert.equal(priceLabel({ priceMinor: null, currency: 'MNT' }, 'en'), 'Price on request');
  assert.equal(priceLabel({ priceMinor: null, currency: 'MNT' }, 'mn'), 'Үнийг лавлана уу');
  assert.match(priceLabel({ priceMinor: 8900000, currency: 'MNT' }, 'mn'), /89.?000/);
});

test('Only tracked stock can run out', () => {
  assert.equal(inStock({ stock: 0 }), false);
  assert.equal(inStock({ stock: 3 }), true);
  assert.equal(inStock({ stock: null }), true);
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
