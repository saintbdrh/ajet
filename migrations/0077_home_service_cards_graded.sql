-- The six service cards on the home page get one look (25 December 2026): the A-JET EC145 in the landscape, every photo with the
-- same colour grade (deeper shadows, warmer highlights, slightly less saturation), so the cards read as one photoshoot.
-- The graded copies are /img/ajet/card-<service>.webp. A card with no saved photo shows its service's own photo, so all six are
-- saved here. A card whose photo staff changed on the Photos screen keeps it: only a missing row or the photo saved before
-- (service-airport-express, service-photo-film, service-resort-transfers) is replaced.
INSERT INTO media_slots (slot_key, image_key, focal_x, focal_y, alt_mn, alt_en, updated_at, updated_by) VALUES
  ('home-service-airport-express', '/img/ajet/card-airport-express.webp', 50, 50,
    $t$Зогсоол дээрх A-JET EC145$t$, $t$The A-JET EC145 on the apron$t$, CURRENT_TIMESTAMP, 'migration'),
  ('home-service-air-ambulance', '/img/ajet/card-air-ambulance.webp', 62, 60,
    $t$Голын хөндийд буусан A-JET EC145$t$, $t$The A-JET EC145 landed in a river valley$t$, CURRENT_TIMESTAMP, 'migration'),
  ('home-service-photo-film', '/img/ajet/card-photo-film.webp', 50, 60,
    $t$Нуурын эрэгт буусан A-JET EC145$t$, $t$The A-JET EC145 landed on a lakeshore$t$, CURRENT_TIMESTAMP, 'migration'),
  ('home-service-scenic-tour', '/img/ajet/card-scenic-tour.webp', 50, 60,
    $t$Улаанбаатарын дээврийн буух талбай дахь A-JET EC145$t$, $t$The A-JET EC145 on a rooftop helipad in Ulaanbaatar$t$, CURRENT_TIMESTAMP, 'migration'),
  ('home-service-special-events', '/img/ajet/card-special-events.webp', 45, 60,
    $t$Шуурганы өмнөх тал нутагт буусан A-JET EC145$t$, $t$The A-JET EC145 on the steppe under a storm sky$t$, CURRENT_TIMESTAMP, 'migration'),
  ('home-service-resort-transfers', '/img/ajet/card-resort-transfers.webp', 60, 60,
    $t$Өвлийн амралтын байшингуудын өмнө буусан A-JET EC145$t$, $t$The A-JET EC145 in the snow in front of resort cabins$t$, CURRENT_TIMESTAMP, 'migration')
ON CONFLICT (slot_key) DO UPDATE SET
  image_key = EXCLUDED.image_key, focal_x = EXCLUDED.focal_x, focal_y = EXCLUDED.focal_y,
  alt_mn = EXCLUDED.alt_mn, alt_en = EXCLUDED.alt_en, updated_at = CURRENT_TIMESTAMP, updated_by = 'migration'
WHERE media_slots.image_key IN (
  '/img/ajet/service-airport-express.webp', '/img/ajet/service-photo-film.webp', '/img/ajet/service-resort-transfers.webp'
);
