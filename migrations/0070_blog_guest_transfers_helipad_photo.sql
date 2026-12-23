-- The ground transfers post shows the client's photo of the van on a helipad (23 December 2026), the one car photo used across the
-- site. Only a post still on an earlier van photo is changed, so a photo chosen in admin stays.
UPDATE blog_posts SET image_key = '/img/ajet/sprinter-helipad.webp', focal_x = 50, focal_y = 60, updated_at = now()
WHERE id = 'guest-transfers'
  AND image_key IN ('/img/ajet/sprinter-side-left.webp', '/img/ajet/van-livery-side.webp', '/img/ajet/van-livery.webp');
