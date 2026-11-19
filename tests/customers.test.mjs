// Recognising the same customer from a phone number or an email, and counting flights.
import test from 'node:test';
import assert from 'node:assert/strict';
import './helpers/ts-resolve.mjs';

const { phoneKey, emailKey, customerKeys, hasContactKey, flightsTotal } = await import('../lib/customer-keys.ts');

test('The same Mongolian number written different ways has one key', () => {
  for (const written of ['99112233', '+976 9911-2233', '976 99112233', '00976 99112233', '(+976) 9911 2233', ' 9911 2233 ']) {
    assert.equal(phoneKey(written), '99112233', written);
  }
});

test('Other numbers keep their digits; junk and too-short input have no key', () => {
  assert.equal(phoneKey('+1 (415) 555-0100'), '14155550100');
  assert.equal(phoneKey('12345'), '');
  assert.equal(phoneKey(''), '');
  assert.equal(phoneKey('no number'), '');
  assert.equal(phoneKey('1'.repeat(16)), '');
});

test('Emails are matched without regard to case or spaces; non-emails have no key', () => {
  assert.equal(emailKey('  Bat@Example.COM '), 'bat@example.com');
  assert.equal(emailKey('bat@example'), '');
  assert.equal(emailKey('not an email'), '');
  assert.equal(emailKey(''), '');
});

test('A customer needs at least one usable contact', () => {
  assert.equal(hasContactKey(customerKeys('', '')), false);
  assert.equal(hasContactKey(customerKeys('12', 'x')), false);
  assert.equal(hasContactKey(customerKeys('99112233', '')), true);
  assert.equal(hasContactKey(customerKeys('', 'a@b.mn')), true);
});

test('Flights are the completed ones plus the earlier ones staff entered, never negative', () => {
  assert.equal(flightsTotal(3, 5), 8);
  assert.equal(flightsTotal(0, 0), 0);
  assert.equal(flightsTotal(-2, 4), 4);
});
