-- Service card photos (25 December 2026): the airport express card shows the rooftop helipad photo, with the client's photograph of
-- the EC145 with its door open in its pop-up; the resort transfers card shows the EC145 at Butele Resort, with the client's forest
-- meadow photograph first in its pop-up; the scenic tour card shows the client's photograph of the EC145 flying away.
-- Only a service still showing its old drafted picture is changed, so a photo an editor chose is kept.

UPDATE charter_services
SET content = content || '{"image": "/img/ajet/ec145-rooftop-snow.webp", "focalX": 88, "focalY": 50, "imageAlt": {"mn": "Ард нь цастай уулс харагдах дээврийн буух талбай дээрх A-JET EC145", "en": "The A-JET EC145 on a rooftop helipad, snowy mountains behind"}, "gallery": ["/img/ajet/ec145-apron-portrait.webp", "/img/ajet/ec145-ub-helipad.webp", "/img/ajet/ec145-door-open-autumn.webp"]}'::jsonb
WHERE id = 'airport-express' AND content->>'image' = '/img/ajet/service-airport-express.webp';

UPDATE charter_services
SET content = content || '{"image": "/img/ajet/butele-winter-ec145.webp", "focalX": 60, "focalY": 60, "imageAlt": {"mn": "Өвлийн амралтын байшингуудын өмнө буусан A-JET EC145", "en": "The A-JET EC145 in the snow in front of resort cabins"}, "gallery": ["/img/ajet/ec145-forest-storm.webp", "/img/ajet/butele-winter-aerial.webp", "/img/ajet/butele-winter-deck.webp", "/img/ajet/toilogt-camp.webp", "/img/ajet/baatarvan-resort.webp", "/img/ajet/caravan-resort.webp"]}'::jsonb
WHERE id = 'resort-transfers' AND content->>'image' = '/img/ajet/service-resort-transfers.webp';

UPDATE charter_services
SET content = content || '{"image": "/img/ajet/ec145-flying-away.webp", "focalX": 50, "focalY": 58, "imageAlt": {"mn": "Цэнхэр тэнгэрт нисэн одож буй EC145", "en": "The EC145 flying away into a blue sky"}}'::jsonb
WHERE id = 'scenic-tour' AND content->>'image' = '/img/ajet/service-scenic-tour.webp';

-- The special events pop-up no longer shows the forest helipad and cabin pictures, unless an editor has changed its gallery.
UPDATE charter_services
SET content = content || '{"gallery": []}'::jsonb
WHERE id = 'special-events' AND content->'gallery' = '["/img/ajet/ec145-forest-pad.webp", "/img/ajet/ec145-cabin.webp"]'::jsonb;
