-- No photo twice on a page and no scene in two services' galleries (22 December 2026). The built-in copies are in
-- lib/charter-services.ts and lib/blog-seed.ts; this updates the same photos where they are saved in the database.

UPDATE charter_services SET content = jsonb_set(content, '{gallery}', (content->'gallery') - 'uploads/5059961f-5027-4bef-bf19-c9902cb17d2e.webp'), updated_at = CURRENT_TIMESTAMP
WHERE id = 'airport-express' AND jsonb_typeof(content->'gallery') = 'array';

UPDATE charter_services SET content = jsonb_set(content, '{gallery}', (content->'gallery') - '/img/ajet/ec145-rooftop-clouds.webp' - '/img/ajet/ec145-rooftop-snow.webp' - '/img/ajet/ec145-river-valley.webp'), updated_at = CURRENT_TIMESTAMP
WHERE id = 'scenic-tour' AND jsonb_typeof(content->'gallery') = 'array';

UPDATE charter_services SET content = jsonb_set(content, '{gallery}', (content->'gallery') - '/img/ajet/butele-winter-lodge.webp'), updated_at = CURRENT_TIMESTAMP
WHERE id = 'resort-transfers' AND content->>'image' = '/img/ajet/butele-winter-lodge.webp' AND jsonb_typeof(content->'gallery') = 'array';

UPDATE blog_posts SET image_key = '/img/ajet/ec145-reindeer-camp.webp', focal_x = 50, focal_y = 50, alt_mn = 'Цаатны хуаранд буусан A-JET EC145', alt_en = 'The A-JET EC145 at a reindeer herders'' camp', updated_at = CURRENT_TIMESTAMP
WHERE id = 'partner-march-nine' AND image_key = '/img/ajet/service-photo-film.webp';

UPDATE blog_posts SET image_key = '/img/ajet/butele-winter-aerial.webp', focal_x = 50, focal_y = 50, alt_mn = 'Өвлийн Бутэлэ амралтын газар, агаараас', alt_en = 'Butèle Resort in winter, from the air', updated_at = CURRENT_TIMESTAMP
WHERE id = 'resort-butele' AND image_key = '/img/ajet/butele-winter-ec145.webp';
