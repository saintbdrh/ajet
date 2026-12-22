-- Puts back the service photos that 0052 replaced: the client chose the earlier set (22 December 2026).

UPDATE charter_services SET content = content || jsonb_build_object('image', '/img/ajet/service-airport-express.webp', 'focalX', 50, 'focalY', 50,
    'imageAlt', jsonb_build_object('mn', 'Нар жаргах үеэр нисэх буудлын талбайд зогсож буй A-JET EC145, бүхээг рүү алхаж буй зорчигчид', 'en', 'The A-JET EC145 on the airport apron at sunset, passengers walking to the cabin')), updated_at = CURRENT_TIMESTAMP
WHERE id = 'airport-express' AND content->>'image' = '/img/ajet/miat-787-clouds.webp';

UPDATE charter_services SET content = content || jsonb_build_object('image', '/img/ajet/service-scenic-tour.webp', 'focalX', 50, 'focalY', 50,
    'gallery', '["/img/ajet/ec145-rooftop-sun.webp"]'::jsonb || COALESCE(content->'gallery', '[]'::jsonb),
    'imageAlt', jsonb_build_object('mn', 'Нар жаргах үеэр Улаанбаатар хотын дээгүүр нисэж буй A-JET EC145', 'en', 'The A-JET EC145 flying over Ulaanbaatar at sunset')), updated_at = CURRENT_TIMESTAMP
WHERE id = 'scenic-tour' AND content->>'image' = '/img/ajet/ec145-rooftop-sun.webp';
