-- The ground transfers post leads with a real photo of the company's van (client, 23 December 2026), shown whole; its window adds the
-- van's other side and its back (components/home/HomeSections.tsx). Only a post still on an earlier photo is changed.
UPDATE blog_posts SET image_key = '/img/ajet/sprinter-side-left.webp', updated_at = now()
WHERE id = 'guest-transfers' AND image_key IN ('/img/ajet/van-livery-side.webp', '/img/ajet/van-livery.webp');
