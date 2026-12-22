-- The resort writes its Mongolian name Баатарван, with one "а" (baatarvan.com, 22 December 2026).

UPDATE blog_posts SET title_mn = REPLACE(title_mn, 'Баатарваан', 'Баатарван'), body_mn = REPLACE(body_mn, 'Баатарваан', 'Баатарван'),
    alt_mn = REPLACE(alt_mn, 'Баатарваан', 'Баатарван'), updated_at = CURRENT_TIMESTAMP
WHERE id = 'resort-baatarvan'; -- the title becomes 'Баатарван амралт'

UPDATE charter_services SET content = REPLACE(content::text, 'Баатарваан', 'Баатарван')::jsonb, updated_at = CURRENT_TIMESTAMP
WHERE content::text LIKE '%Баатарваан%';
