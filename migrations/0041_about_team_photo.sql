-- The About page photo (slot "corporate") was still the stock mountain placeholder seeded by migration 0001. It becomes our pilot and
-- EC145 on a helipad in Ulaanbaatar (December 2026). Only the untouched placeholder changes: a photo the staff chose stays as it is.
UPDATE media_slots SET
  image_key = '/img/ajet/ec145-ub-helipad-pilot.webp',
  poster_key = NULL,
  focal_x = 55,
  focal_y = 60,
  alt_mn = 'Улаанбаатар дахь буух талбай дээрх A-JET-ийн EC145 болон нисгэгч',
  alt_en = 'An A-JET EC145 and its pilot on a helipad in Ulaanbaatar',
  updated_at = CURRENT_TIMESTAMP,
  updated_by = 'migration'
WHERE slot_key = 'corporate' AND image_key = '/img/mountains.jpg';
