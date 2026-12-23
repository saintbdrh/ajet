-- Undoes 0061: the summer cap's earlier Mongolian name, where 0061 changed it.
UPDATE shop_products SET
  name = REPLACE(name::text, 'Зуны саравчтай малгай', 'Зуны нарны халхавчтай малгай')::jsonb,
  description = REPLACE(description::text, 'саравчтай малгай', 'нарны халхавчтай малгай')::jsonb,
  updated_at = CURRENT_TIMESTAMP
WHERE slug = 'summer-cap';
DELETE FROM schema_migrations WHERE name = '0061_summer_cap_name.sql';
