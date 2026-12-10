// The booking form's places and routes: the location list, Cyrillic search, and the round-trip route rules (lib/flight-locations.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import './helpers/ts-resolve.mjs';

const { mongoliaLocations } = await import('../lib/mongolia-locations.ts');
const { administrativePlace, fold, placeKey, routeLine, routeNames, searchPlaces, MAX_STOPS, MAX_PASSENGERS } = await import('../lib/flight-locations.ts');

test('The location list has Ulaanbaatar, all 21 aimags with their soums, and unique codes', () => {
  const aimags = mongoliaLocations.filter((area) => area.kind === 'aimag');
  assert.equal(aimags.length, 21);
  assert.equal(mongoliaLocations[0].mn, 'Улаанбаатар');
  assert.equal(mongoliaLocations[0].subs.length, 9);
  for (const aimag of aimags) assert.ok(aimag.subs.length >= 2, `${aimag.mn} has its soums`);
  assert.ok(aimags.reduce((sum, aimag) => sum + aimag.subs.length, 0) >= 320, 'about 330 soums');
  const codes = mongoliaLocations.flatMap((area) => [area.code, ...area.subs.map((sub) => sub.code)]);
  assert.equal(new Set(codes).size, codes.length, 'codes are unique');
  assert.ok(codes.every((code) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(code)), 'codes are plain slugs');
  const zavkhan = aimags.find((area) => area.mn === 'Завхан');
  assert.ok(zavkhan.subs.some((sub) => sub.mn === 'Улиастай') && zavkhan.subs.some((sub) => sub.mn === 'Тосонцэнгэл'));
});

test('Search finds provinces and soums in Cyrillic, without the Ө/Ү/Й marks, and in Latin', () => {
  assert.equal(fold('Өлгий'), fold('олгии'));
  const first = (query, locale = 'mn') => searchPlaces(query, locale)[0]?.label;
  assert.equal(first('Улиастай'), 'Улиастай сум, Завхан');
  assert.equal(first('улиастаи'), 'Улиастай сум, Завхан');
  assert.equal(first('завхан'), 'Завхан аймаг');
  assert.ok(searchPlaces('тосонцэнгэл', 'mn').some((option) => option.label === 'Тосонцэнгэл сум, Завхан'), 'same soum name in two aimags');
  assert.ok(searchPlaces('Тосонцэнгэл', 'mn').some((option) => option.label === 'Тосонцэнгэл сум, Хөвсгөл'));
  assert.equal(first('Uliastai', 'en'), 'Uliastai Soum, Zavkhan');
  assert.equal(first('хан-уул'), 'Хан-Уул дүүрэг, Улаанбаатар');
  assert.equal(first('ховсгол'), 'Хөвсгөл аймаг', 'the aimag comes before a soum of the same name');
  assert.equal(searchPlaces('ховсгол', 'mn')[1].label, 'Хөвсгөл сум, Дорноговь');
  assert.deepEqual(searchPlaces('   ', 'mn'), []);
});

test('Administrative places are rebuilt from their codes; unknown codes are refused', () => {
  const place = administrativePlace('x', 'zavkhan', 'zavkhan-uliastai', 'mn');
  assert.equal(place.locationName, 'Улиастай сум, Завхан');
  assert.equal(place.provinceName, 'Завхан');
  assert.equal(administrativePlace('x', 'zavkhan', 'khovsgol-moron', 'mn'), null, 'soum from another aimag');
  assert.equal(administrativePlace('x', 'atlantis', undefined, 'mn'), null);
});

test('Round trips return to the departure once, never as a stored stop or a duplicate', () => {
  const ub = administrativePlace('d', 'ulaanbaatar', undefined, 'mn');
  const zavkhan = administrativePlace('a', 'zavkhan', undefined, 'mn');
  const khovsgol = administrativePlace('b', 'khovsgol', undefined, 'mn');
  assert.equal(routeLine(ub, [zavkhan, khovsgol], true), 'Улаанбаатар → Завхан аймаг → Хөвсгөл аймаг → Улаанбаатар');
  assert.equal(routeLine(ub, [zavkhan, khovsgol], false), 'Улаанбаатар → Завхан аймаг → Хөвсгөл аймаг');
  const backHome = administrativePlace('c', 'ulaanbaatar', undefined, 'mn');
  assert.deepEqual(routeNames(ub, [zavkhan, backHome], true), ['Улаанбаатар', 'Завхан аймаг', 'Улаанбаатар'], 'no second return');
  const custom = { id: 'k', type: 'custom', locationName: 'Хагийн Хар нуур' };
  assert.equal(placeKey(custom), placeKey({ ...custom, id: 'other', locationName: 'хагийн хар нуур' }));
  assert.equal(MAX_STOPS, 8);
  assert.equal(MAX_PASSENGERS, 16);
});
