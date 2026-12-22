-- Different subjects on the service cards instead of the same helicopter (22 December 2026). The built-in copies are in
-- lib/charter-services.ts; this updates the services saved on the admin Services screen with the previous main photo.

UPDATE charter_services SET content = content || jsonb_build_object('image', '/img/ajet/miat-787-clouds.webp', 'focalX', 60, 'focalY', 50,
    'imageAlt', jsonb_build_object('mn', 'МИАТ-ийн Boeing 787 онгоц үүлэн дээгүүр нисэж байна', 'en', 'A MIAT Mongolian Airlines Boeing 787 above the clouds')), updated_at = CURRENT_TIMESTAMP
WHERE id = 'airport-express' AND content->>'image' = '/img/ajet/service-airport-express.webp';

UPDATE charter_services SET content = content || jsonb_build_object('image', '/img/ajet/ec145-rooftop-sun.webp', 'focalX', 50, 'focalY', 50,
    'imageAlt', jsonb_build_object('mn', 'Улаанбаатар хотын дээврийн буух талбай дахь A-JET EC145', 'en', 'The A-JET EC145 on a rooftop helipad in Ulaanbaatar')), updated_at = CURRENT_TIMESTAMP
WHERE id = 'scenic-tour' AND content->>'image' = '/img/ajet/service-scenic-tour.webp';

UPDATE charter_services SET content = jsonb_set(content, '{gallery}', (content->'gallery') - '/img/ajet/ec145-rooftop-sun.webp'), updated_at = CURRENT_TIMESTAMP
WHERE id = 'scenic-tour' AND content->>'image' = '/img/ajet/ec145-rooftop-sun.webp' AND jsonb_typeof(content->'gallery') = 'array';
