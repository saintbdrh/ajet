import test from 'node:test';
import assert from 'node:assert/strict';
import './helpers/ts-resolve.mjs';

const { charterServices, shortSite } = await import('../lib/charter-services.ts');

test('Airport flight sites get short names for the route line', () => {
  const sites = charterServices.find((service) => service.id === 'airport-express').groups.flatMap((group) => group.items);
  assert.deepEqual(sites.map((site) => shortSite(site.mn)), ['Чингис хаан (ZMCK)', 'Модун хаан', 'Богд хан (ZMBK)', 'Хийморь', 'Бага тэнгэр']);
  assert.deepEqual(sites.map((site) => shortSite(site.en)), ['Chinggis Khaan (ZMCK)', 'Moduun Khaan', 'Bogd Khan (ZMBK)', 'Khiimori', 'Baga Tenger']);
  // A name that is only the suffix, or has none, stays whole.
  assert.equal(shortSite('Helipad'), 'Helipad');
  assert.equal(shortSite('Тэрэлж'), 'Тэрэлж');
});
