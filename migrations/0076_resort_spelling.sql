-- "Resort" is written "ресорт" in Mongolian, not "резорт" (client, 25 December 2026): in saved services and blog posts, the
-- resort transfers card title and the Butele Resort post among them. The built-in text is lib/blog-seed.ts.

UPDATE charter_services
SET content = replace(replace(content::text, 'резорт', 'ресорт'), 'Резорт', 'Ресорт')::jsonb
WHERE content::text ILIKE '%резорт%';

UPDATE blog_posts
SET title_mn = replace(replace(title_mn, 'резорт', 'ресорт'), 'Резорт', 'Ресорт'),
    body_mn = replace(replace(body_mn, 'резорт', 'ресорт'), 'Резорт', 'Ресорт')
WHERE title_mn ILIKE '%резорт%' OR body_mn ILIKE '%резорт%';

-- The Butele post's title, written out in full so the built-in post and the migrations stay equal (tests/blog-seed.test.mjs).
UPDATE blog_posts SET title_mn = $t$Бүтэлэ ресорт$t$ WHERE id = 'resort-butele' AND title_mn = $t$Бүтэлэ резорт$t$;
