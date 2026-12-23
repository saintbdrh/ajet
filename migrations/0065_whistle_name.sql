-- The whistle's shorter shop name (23 December 2026): "Титан шүгэл" / "Titanium whistle". Only the seeded wording is replaced,
-- so a name staff have since changed on the Shop screen stays as it is.

UPDATE shop_products SET name = jsonb_set(name, '{mn}', '"Титан шүгэл"'), updated_at = CURRENT_TIMESTAMP
WHERE name->>'mn' = 'Титан аврах дохионы шүгэл';
UPDATE shop_products SET name = jsonb_set(name, '{en}', '"Titanium whistle"'), updated_at = CURRENT_TIMESTAMP
WHERE name->>'en' = 'Titanium emergency signal whistle';
