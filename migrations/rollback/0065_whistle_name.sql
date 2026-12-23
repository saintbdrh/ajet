-- Undo 0065: the whistle's original shop name.

UPDATE shop_products SET name = jsonb_set(name, '{mn}', '"Титан аврах дохионы шүгэл"'), updated_at = CURRENT_TIMESTAMP
WHERE name->>'mn' = 'Титан шүгэл';
UPDATE shop_products SET name = jsonb_set(name, '{en}', '"Titanium emergency signal whistle"'), updated_at = CURRENT_TIMESTAMP
WHERE name->>'en' = 'Titanium whistle';
