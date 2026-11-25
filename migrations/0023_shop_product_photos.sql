-- Photos for the three starter shop products, supplied by the company (public/img/shop). Only products that still have no photo are
-- filled in, so a photo an editor already chose is never replaced. Prices and details are still to come, so the products stay
-- flagged as placeholders.

UPDATE shop_products SET image_key = '/img/shop/caps-wool.jpg' WHERE slug = 'cashmere-hat' AND image_key = '';
UPDATE shop_products SET image_key = '/img/shop/cap-navy.jpg' WHERE slug = 'summer-cap' AND image_key = '';
UPDATE shop_products SET image_key = '/img/shop/whistle.jpg' WHERE slug = 'signal-whistle' AND image_key = '';
