-- Departures are accepted from 05:00 since December 2026 (lib/flight-locations.ts DEPARTURE_TIMES). The EC145 post of migration 0036
-- still says 07:00; only that sentence changes, and only where the staff have not rewritten it.
UPDATE blog_posts SET
  body_mn = replace(body_mn, 'Бид өдрийн цагаар, 07:00–19:00 хооронд нисдэг.', 'Бид өдрийн цагаар, 05:00–19:00 хооронд нисдэг.'),
  body_en = replace(body_en, 'We fly in daylight, between 07:00 and 19:00.', 'We fly in daylight, between 05:00 and 19:00.')
WHERE id = 'ec145-helicopter';
