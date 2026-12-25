-- The client's real product photographs replace the drafted pictures of the hats and the whistle (25 December 2026), only where
-- the product still shows the old picture, so a photo an editor chose is kept. The A-JET umbrella joins the shop after the tote bag,
-- a placeholder like the others until its price and details are known; skipped if staff already added it.

UPDATE shop_products SET image_key = '/img/shop/cap-tan.webp' WHERE slug = 'cashmere-hat' AND image_key = '/img/shop/caps-wool.jpg';
UPDATE shop_products SET image_key = '/img/shop/cap-black.webp' WHERE slug = 'summer-cap' AND image_key = '/img/shop/cap-navy.jpg';
UPDATE shop_products SET image_key = '/img/shop/whistle-titanium.webp' WHERE slug = 'signal-whistle' AND image_key = '/img/shop/whistle.jpg';

INSERT INTO shop_products (slug, name, description, image_key, published, placeholder, sort_order) VALUES
  ('umbrella',
   '{"mn": "Шүхэр", "en": "Umbrella"}'::jsonb,
   '{"mn": "A-JET-ийн тэмдэгтэй хар хөх шүхэр. Дэлгэрэнгүй мэдээллийг удахгүй нэмнэ.", "en": "A navy umbrella with the A-JET mark. Full details coming soon."}'::jsonb,
   '/img/shop/umbrella.webp', 1, 1, 50)
ON CONFLICT (slug) DO NOTHING;
