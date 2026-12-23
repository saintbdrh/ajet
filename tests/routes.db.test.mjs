// Routes against a real Postgres (migration 0015): the seeds equal what was in the code, and the database refuses bad data.
import test from 'node:test';
import assert from 'node:assert/strict';
import { testDatabaseUrl, createTestDatabase } from './helpers/test-db.mjs';

const { referencePlaces } = await import('../lib/planner.ts');
const { expressSites } = await import('../lib/experiences.ts');
const { defaultLakeTour } = await import('../lib/route-data.ts');

const skip = !testDatabaseUrl && 'TEST_DATABASE_URL is not set';
function suite(name, run) {
  test(name, { skip }, async () => {
    const database = await createTestDatabase();
    try { await run(database); } finally { await database.close(); }
  });
}

suite('The seeds are exactly the places, sites and lake tour that were in the code', async ({ pool }) => {
  const planner = (await pool.query(`SELECT id, name_mn AS mn, name_en AS en, latitude AS lat, longitude AS lng FROM route_places WHERE kind = 'planner' ORDER BY order_index`)).rows;
  assert.deepEqual(planner, referencePlaces.map((place) => ({ id: place.id, mn: place.mn, en: place.en, lat: place.lat, lng: place.lng })));
  const sites = (await pool.query(`SELECT id, name_mn AS mn, name_en AS en FROM route_places WHERE kind = 'landing_site' ORDER BY order_index`)).rows;
  assert.deepEqual(sites, expressSites.map((site) => ({ id: site.id, mn: site.mn, en: site.en })));
  const tour = (await pool.query(`SELECT package_price_minor::int AS price, package_currency AS currency, package_party AS party FROM routes WHERE id = 'khagiin-khar' AND kind = 'tour'`)).rows[0];
  assert.deepEqual(tour, { price: defaultLakeTour.priceMinor, currency: defaultLakeTour.currency, party: defaultLakeTour.party });
  const stops = (await pool.query(`SELECT position, variant, name_mn AS mn, name_en AS en FROM route_stops WHERE route_id = 'khagiin-khar' ORDER BY position, id`)).rows;
  assert.deepEqual(stops, defaultLakeTour.stops.map((stop) => ({ position: stop.position, variant: stop.variant, mn: stop.mn, en: stop.en })));
});

suite('A planner place needs coordinates, both or neither, within range; a landing site needs none', async ({ pool }) => {
  const add = (id, kind, lat, lng) => pool.query(`INSERT INTO route_places (id, kind, name_mn, name_en, latitude, longitude) VALUES ($1, $2, 'м', 'e', $3, $4)`, [id, kind, lat, lng]);
  await add('site-a', 'landing_site', null, null);
  await add('place-a', 'planner', 48, 107);
  await assert.rejects(add('place-b', 'planner', null, null), /route_places_planner_needs_coordinates/);
  await assert.rejects(add('place-c', 'landing_site', 48, null), /route_places_coordinates_pair/);
  await assert.rejects(add('place-d', 'planner', 91, 107), /route_places_latitude_check/);
  await assert.rejects(add('Bad Id', 'planner', 48, 107), /route_places_id_check/);
  await assert.rejects(pool.query(`INSERT INTO route_places (id, kind, name_mn, name_en) VALUES ('x1', 'airport', 'м', 'e')`), /route_places_kind_check/);
});

suite('A route is a standard one or a tour; a package price comes with its currency and party size', async ({ pool }) => {
  await assert.rejects(pool.query(`INSERT INTO routes (id, kind, name_mn, name_en) VALUES ('r1', 'weird', 'м', 'e')`), /routes_kind_check/);
  await assert.rejects(pool.query(`INSERT INTO routes (id, kind, name_mn, name_en, package_price_minor) VALUES ('r2', 'tour', 'м', 'e', 5000)`), /routes_package_complete/);
  await assert.rejects(pool.query(`INSERT INTO routes (id, kind, name_mn, name_en, package_price_minor, package_currency, package_party) VALUES ('r3', 'tour', 'м', 'e', 5000, 'EUR', 4)`), /routes_package_currency_check/);
  await pool.query(`INSERT INTO routes (id, kind, name_mn, name_en, from_place, to_place, flight_minutes) VALUES ('ub-terelj', 'standard', 'м', 'UB to Terelj', 'ub', 'terelj', 20)`);
  await assert.rejects(pool.query(`INSERT INTO routes (id, kind, name_mn, name_en, flight_minutes) VALUES ('r4', 'standard', 'м', 'e', 0)`), /routes_flight_minutes_check/);
});

suite('Deleting a place leaves its routes without it; deleting a tour deletes its stops', async ({ pool }) => {
  await pool.query(`INSERT INTO routes (id, kind, name_mn, name_en, from_place, to_place) VALUES ('ub-gobi', 'standard', 'м', 'UB to Gobi', 'ub', 'gobi')`);
  await pool.query(`DELETE FROM route_places WHERE id = 'gobi'`);
  const route = (await pool.query(`SELECT from_place, to_place FROM routes WHERE id = 'ub-gobi'`)).rows[0];
  assert.deepEqual(route, { from_place: 'ub', to_place: null }, 'the route stays, the missing end is empty (it is then not shown)');
  assert.equal((await pool.query(`SELECT count(*)::int AS n FROM route_stops WHERE route_id = 'khagiin-khar'`)).rows[0].n, 10);
  await pool.query(`DELETE FROM routes WHERE id = 'khagiin-khar'`);
  assert.equal((await pool.query(`SELECT count(*)::int AS n FROM route_stops`)).rows[0].n, 0);
});

suite('A route can use an internal price, which can later disappear without breaking the route', async ({ pool }) => {
  await pool.query(`INSERT INTO pricing_items (id, kind, label_mn, label_en, amount_minor, currency, unit, is_published, order_index) VALUES ('price-1', 'route', 'м', 'UB-Terelj', 100000, 'USD', 'per_flight', 1, 1)`);
  await pool.query(`INSERT INTO routes (id, kind, name_mn, name_en, from_place, to_place, pricing_item_id, show_price) VALUES ('ub-terelj', 'standard', 'м', 'UB to Terelj', 'ub', 'terelj', 'price-1', 1)`);
  await pool.query(`DELETE FROM pricing_items WHERE id = 'price-1'`);
  assert.equal((await pool.query(`SELECT pricing_item_id FROM routes WHERE id = 'ub-terelj'`)).rows[0].pricing_item_id, null);
});
