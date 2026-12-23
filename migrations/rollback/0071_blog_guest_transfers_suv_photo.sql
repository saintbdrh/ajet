-- Undo 0071: the ground transfers post leads with the van again.
UPDATE blog_posts SET image_key = '/img/ajet/sprinter-helipad.webp',
  alt_mn = $t$A-JET-ийн тэмдэгтэй хар Mercedes-Benz Sprinter$t$, alt_en = $t$The black Mercedes-Benz Sprinter in A-JET livery$t$, updated_at = now()
WHERE id = 'guest-transfers' AND image_key = '/img/ajet/byd-suv-helipad.webp';
