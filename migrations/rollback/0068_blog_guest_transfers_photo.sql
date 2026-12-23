-- Undo 0068: the ground transfers post leads with both vans again.
UPDATE blog_posts SET image_key = '/img/ajet/van-livery.webp', updated_at = now()
WHERE id = 'guest-transfers' AND image_key = '/img/ajet/van-livery-side.webp';
