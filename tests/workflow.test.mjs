import test from 'node:test';
import assert from 'node:assert/strict';
import { distanceKm, validCoordinates, plannerEnquiry } from '../lib/planner.ts';
import { requestFeedback } from '../lib/request-feedback.ts';

test('Planner carries a valid return journey into the enquiry', () => {
  const fleet = [{ name: 'Airbus EC145', seats: 8 }];
  const query = { planner: '1', from: 'Ulaanbaatar', to: 'Terelj', fromLat: '47.92', fromLng: '106.92', toLat: '47.95', toLng: '107.45', pax: '6', waiting: '2', roundTrip: 'true', date: '2027-04-02', aircraft: 'Airbus EC145' };
  const result = plannerEnquiry(query, 'en', fleet);
  assert.equal(result.pax, '6');
  assert.equal(result.roundTrip, true);
  assert.equal(result.date, '2027-04-02');
  assert.match(result.notes, /39.6 km/);
  for (const change of [{ pax: '9' }, { waiting: '-1' }, { toLat: '91' }, { toLng: ['107'] }, { toLat: '47.92', toLng: '106.92' }]) {
    assert.equal(plannerEnquiry({ ...query, ...change }, 'en', fleet), undefined);
  }
  assert.equal(plannerEnquiry({ ...query, date: '2027-02-31' }, 'mn', fleet).date, '');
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
