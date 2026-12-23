-- The ground transfers post leads with one van (client, 23 December 2026); its window shows both vans and the SUV
-- (components/home/HomeSections.tsx). Only a post still on the old photo is changed, so a photo chosen in admin stays.
UPDATE blog_posts SET image_key = '/img/ajet/van-livery-side.webp', updated_at = now()
WHERE id = 'guest-transfers' AND image_key = '/img/ajet/van-livery.webp';
