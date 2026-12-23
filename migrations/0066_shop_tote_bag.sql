-- The A-JET tote bag joins the shop (23 December 2026), after the whistle, with the photo from the client's design file.
-- Like the first three products it is a placeholder until the price and details are known. Skipped if staff already added it.

INSERT INTO shop_products (slug, name, description, image_key, published, placeholder, sort_order) VALUES
  ('tote-bag',
   '{"mn": "Даавуун цүнх", "en": "Tote bag"}'::jsonb,
   '{"mn": "A-JET-ийн тэмдэгтэй цагаан даавуун цүнх. Дэлгэрэнгүй мэдээллийг удахгүй нэмнэ.", "en": "A white canvas tote bag with the A-JET mark. Full details coming soon."}'::jsonb,
   '/img/shop/totebag.webp', 1, 1, 40)
ON CONFLICT (slug) DO NOTHING;
