-- The airport-side helipad is written "Модун хаан", not "Мөдөн хаан" (client, 24 December 2026), also in services saved on the admin
-- Services screen. The built-in text is lib/charter-services.ts.
UPDATE charter_services SET content = replace(content::text, 'Мөдөн хаан', 'Модун хаан')::jsonb
WHERE content::text LIKE '%Мөдөн хаан%';
