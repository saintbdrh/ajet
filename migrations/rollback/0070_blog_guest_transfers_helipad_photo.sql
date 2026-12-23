-- Undo 0070: the ground transfers post shows the van's side photo again.
UPDATE blog_posts SET image_key = '/img/ajet/sprinter-side-left.webp', focal_y = 50, updated_at = now()
WHERE id = 'guest-transfers' AND image_key = '/img/ajet/sprinter-helipad.webp';
