-- Undo 0066: take the tote bag out of the shop. Order requests keep their own copy of the name.

DELETE FROM shop_products WHERE slug = 'tote-bag';
