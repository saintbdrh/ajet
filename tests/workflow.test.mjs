import test from 'node:test';
import assert from 'node:assert/strict';
import './helpers/ts-resolve.mjs';

const { distanceKm, validCoordinates, plannerEnquiry } = await import('../lib/planner.ts');
const { requestFeedback } = await import('../lib/request-feedback.ts');
const { journeyEnquiry, journeyIdeas } = await import('../lib/communication.ts');

test('Journey ideas seed localized enquiry notes only from known identifiers', () => {
  for (const id of Object.keys(journeyIdeas)) {
    for (const locale of ['en', 'mn']) {
      assert.equal(journeyEnquiry(id, locale).notes, journeyIdeas[id][locale]);
      assert.deepEqual(Object.keys(journeyEnquiry(id, locale)), ['notes']);
    }
  }
  for (const invalid of [undefined, null, ['leisure'], 'unknown', '__proto__', 'constructor', '<script>']) {
    assert.equal(journeyEnquiry(invalid, 'en'), undefined);
  }
});

test('Planner carries a valid return journey into the enquiry', () => {
  const fleet = [{ name: 'Airbus EC145', seats: 8 }];
  const query = { planner: '1', from: 'Ulaanbaatar', to: 'Terelj', fromLat: '47.92', fromLng: '106.92', toLat: '47.95', toLng: '107.45', pax: '6', waiting: '2', roundTrip: 'true', date: '2027-04-02', aircraft: 'Airbus EC145' };
  const result = plannerEnquiry(query, 'en', fleet);
  assert.equal(result.pax, '6');
  assert.equal(result.roundTrip, true);
  assert.equal(result.date, '2027-04-02');
  assert.match(result.notes, /39.6 km/);
  assert.match(result.notes, /Aircraft preference: Airbus EC145/, 'the chosen aircraft reaches the enquiry notes');
  // A bad route cannot be repaired, so it is refused.
  for (const change of [{ toLat: '91' }, { toLng: ['107'] }, { toLat: '47.92', toLng: '106.92' }, { to: 'X' }]) {
    assert.equal(plannerEnquiry({ ...query, ...change }, 'en', fleet), undefined);
  }
  // Everything else is repaired, so one odd value never empties the planner.
  assert.equal(plannerEnquiry({ ...query, pax: '9' }, 'en', fleet).pax, '8');
  assert.equal(plannerEnquiry({ ...query, pax: '2.6' }, 'en', fleet).pax, '3');
  assert.equal(plannerEnquiry({ ...query, pax: '0' }, 'en', fleet).pax, '1');
  assert.equal(plannerEnquiry({ ...query, pax: 'abc' }, 'en', fleet).pax, '4');
  assert.equal(plannerEnquiry({ ...query, waiting: '-1' }, 'en', fleet).waiting, '0');
  assert.equal(plannerEnquiry({ ...query, waiting: '500' }, 'en', fleet).waiting, '168');
  assert.equal(plannerEnquiry({ ...query, waiting: '' }, 'en', fleet).waiting, '0');
  assert.equal(plannerEnquiry({ ...query, date: '2027-02-31' }, 'mn', fleet).date, '');
  // Takeoff from 05:00 to 19:00, every half hour; any other time is dropped.
  for (const time of ['05:00', '07:30', '19:00']) assert.equal(plannerEnquiry({ ...query, time }, 'en', fleet).time, time);
  for (const time of ['04:30', '19:30', '09:10', undefined]) assert.equal(plannerEnquiry({ ...query, time }, 'en', fleet).time, '');
});

test('Geographic distance is finite and coordinates are bounded', () => {
  assert.equal(validCoordinates(NaN, 106), false);
  assert.equal(validCoordinates(48, 181), false);
  const a = { lat: 47.92, lng: 106.92 };
  assert.equal(distanceKm(a, a), 0);
  assert.ok(Number.isFinite(distanceKm({ lat: 0, lng: 0 }, { lat: 0, lng: 180 })));
});

test('Notification failure preserves the saved reference without claiming delivery', () => {
  for (const code of ['notification_failed', 'notification_not_configured']) {
    const message = requestFeedback(code, 'Q-TEST-123', 'en');
    assert.match(message, /saved as Q-TEST-123/);
    assert.match(message, /not delivered/);
    assert.match(requestFeedback(code, 'Q-TEST-123', 'mn'), /Q-TEST-123/);
  }
  assert.doesNotMatch(requestFeedback('persistence_unavailable', undefined, 'en'), /saved as/);
  assert.match(requestFeedback('rate_limited', undefined, 'en'), /wait/);
  assert.match(requestFeedback('captcha', undefined, 'en'), /verification/);
});
