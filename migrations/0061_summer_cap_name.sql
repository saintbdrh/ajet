-- The summer cap's Mongolian name (client, 23 December 2026). Wording staff have since changed on the Shop screen is left as it is.

UPDATE shop_products SET
  name = REPLACE(name::text, 'Зуны нарны халхавчтай малгай', 'Зуны саравчтай малгай')::jsonb,
  description = REPLACE(description::text, 'нарны халхавчтай малгай', 'саравчтай малгай')::jsonb,
  updated_at = CURRENT_TIMESTAMP
WHERE slug = 'summer-cap' AND (name::text LIKE '%Зуны нарны халхавчтай малгай%' OR description::text LIKE '%нарны халхавчтай малгай%');
