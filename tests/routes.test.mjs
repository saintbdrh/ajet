// Tours and their stops, the published price, the booking prefill and readable ids (lib/route-data.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import './helpers/ts-resolve.mjs';

const { defaultLakeTour, tourVariants, tourVariantName, tourStops, tourDestination, tourPrice, tourPriceLabel, tourEnquiry, slugify } = await import('../lib/route-data.ts');
const { lakeTour, lakeTourPrice, lakeStops } = await import('../lib/lake-tour.ts');

test('The built-in lake tour matches what was published before routes became editable', () => {
  assert.deepEqual(tourVariants(defaultLakeTour), ['tuul', 'city']);
  for (const locale of ['mn', 'en']) {
    for (const variant of ['tuul', 'city']) {
      assert.deepEqual(tourStops(defaultLakeTour, locale, variant), lakeStops(locale, variant), `${locale} ${variant}`);
    }
    assert.equal(tourVariantName(defaultLakeTour, locale, 'tuul'), lakeTour[locale].tuul);
    assert.equal(tourVariantName(defaultLakeTour, locale, 'city'), lakeTour[locale].city);
  }
  const price = tourPrice(defaultLakeTour);
  assert.equal(price.total, lakeTourPrice.total);
  assert.equal(price.perPerson, lakeTourPrice.perPerson);
  assert.equal(price.party, lakeTourPrice.party);
  assert.equal(price.currency, lakeTourPrice.currency);
});

test('A tour shows the stops of the chosen version, in order', () => {
  assert.deepEqual(tourStops(defaultLakeTour, 'en', 'city'), ['ZMUB (Ulaanbaatar)', 'Central Ulaanbaatar', 'Yestiin hot springs', 'Kherkhluur', 'Minj River area', 'Khagiin Khar Lake', 'Central Ulaanbaatar', 'ZMUB']);
  const shuffled = { ...defaultLakeTour, stops: [...defaultLakeTour.stops].reverse() };
  assert.deepEqual(tourStops(shuffled, 'en', 'tuul'), tourStops(defaultLakeTour, 'en', 'tuul'), 'order follows the position, not the list');
});

test('The turning point is where the tour starts coming back', () => {
  assert.equal(tourDestination(tourStops(defaultLakeTour, 'en', 'tuul')), 'Khagiin Khar Lake');
  assert.equal(tourDestination(['A', 'B', 'C']), 'B', 'without a repeated place, the stop before the end');
  assert.equal(tourDestination(['A']), 'A');
  assert.equal(tourDestination([]), '');
});

test('The published price: total, per person and a label; none when not set', () => {
  assert.equal(tourPriceLabel(defaultLakeTour, 'en'), '10,500 USD · 8 people');
  assert.equal(tourPriceLabel(defaultLakeTour, 'mn'), '10,500 USD · 8 хүн');
  assert.equal(tourPrice({ ...defaultLakeTour, priceMinor: null, currency: null, party: null }), null);
  assert.equal(tourPriceLabel({ ...defaultLakeTour, priceMinor: null, currency: null, party: null }, 'en'), '');
  assert.equal(tourPrice({ ...defaultLakeTour, priceMinor: 1050000, currency: 'USD', party: 4 }).perPerson, 2625);
});

test('Booking the tour prefills the request, and refuses an unknown version', () => {
  const enquiry = tourEnquiry(defaultLakeTour, 'en', 'Khagiin Khar Lake helicopter tour', 'tuul');
  assert.equal(enquiry.from, 'ZMUB (Ulaanbaatar)');
  assert.equal(enquiry.to, 'Khagiin Khar Lake');
  assert.equal(enquiry.roundTrip, true);
  assert.match(enquiry.notes, /^Khagiin Khar Lake helicopter tour\n/);
  assert.match(enquiry.notes, /Tuul River area → Yestiin hot springs/);
  for (const bad of [undefined, null, 'x', '__proto__', ['tuul'], 5]) assert.equal(tourEnquiry(defaultLakeTour, 'en', 't', bad), undefined);
  const plain = { id: 'p', priceMinor: null, currency: null, party: null, stops: [{ position: 1, variant: null, mn: 'A', en: 'A' }, { position: 2, variant: null, mn: 'B', en: 'B' }, { position: 3, variant: null, mn: 'C', en: 'C' }] };
  assert.equal(tourEnquiry(plain, 'en', 'Tour', undefined).to, 'B', 'a tour with no versions needs no choice');
});

test('Ids made from names are short, lowercase and safe', () => {
  assert.equal(slugify('Bogd Khan Heliport (ZMBK)'), 'bogd-khan-heliport-zmbk');
  assert.equal(slugify('  Ulaanbaatar → Terelj  '), 'ulaanbaatar-terelj');
  assert.equal(slugify('Тэрэлж'), 'item', 'a name with no latin letters falls back');
  assert.equal(slugify('Тэрэлж', 'place'), 'place');
  assert.ok(slugify('x'.repeat(100)).length <= 36);
  assert.match(slugify('Ünïcödé Café'), /^[a-z0-9][a-z0-9-]*$/);
});
