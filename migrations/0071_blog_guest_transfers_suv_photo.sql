-- The ground transfers post leads with the client's photo of the BYD SUV on a helipad (23 December 2026); its window adds the van
-- (components/home/HomeSections.tsx). Only a post still on an earlier car photo is changed, so a photo chosen in admin stays.
UPDATE blog_posts SET image_key = '/img/ajet/byd-suv-helipad.webp', focal_x = 50, focal_y = 60,
  alt_mn = $t$A-JET-ийн тэмдэгтэй BYD жийп$t$, alt_en = $t$The BYD SUV in A-JET livery$t$, updated_at = now()
WHERE id = 'guest-transfers'
  AND image_key IN ('/img/ajet/sprinter-helipad.webp', '/img/ajet/sprinter-side-left.webp', '/img/ajet/van-livery-side.webp', '/img/ajet/van-livery.webp');
