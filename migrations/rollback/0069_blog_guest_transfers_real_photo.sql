-- Undo 0069: the ground transfers post leads with the van cut-out again.
UPDATE blog_posts SET image_key = '/img/ajet/van-livery-side.webp', updated_at = now()
WHERE id = 'guest-transfers' AND image_key = '/img/ajet/sprinter-side-left.webp';
