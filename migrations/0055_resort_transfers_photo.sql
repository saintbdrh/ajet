-- Resort Transfers gets a photo of its own instead of Butèle's, which already shows with the resorts (22 December 2026).
-- The built-in copy is in lib/charter-services.ts; this updates the service where it is saved in the database.

UPDATE charter_services SET content = content || jsonb_build_object('image', '/img/ajet/service-resort-transfers.webp', 'focalX', 30, 'focalY', 50,
    'imageAlt', jsonb_build_object('mn', 'Уулын дундах гэр баазад буусан A-JET EC145, бааз руу алхаж буй зочид', 'en', 'The A-JET EC145 landed at a ger camp in the mountains, guests walking to the lodge')), updated_at = CURRENT_TIMESTAMP
WHERE id = 'resort-transfers' AND content->>'image' = '/img/ajet/butele-winter-lodge.webp';
