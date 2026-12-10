-- Client brief (December 2026): copy the editors may already have saved on the Text screen.
--
-- 1. The flight-hours figure becomes 10,000+ (it was supplied as 2,500+). Only the supplied figure is replaced; a different value an
--    editor typed stays.
-- 2. "Sparrow Lounge" is renamed "A-Jet Lounge" wherever saved text still uses the old name.

UPDATE site_copy SET value = '10,000+' WHERE key = 'fact4Value' AND btrim(value) = '2,500+';
UPDATE site_copy SET value = replace(value, 'Sparrow Lounge', 'A-Jet Lounge') WHERE value LIKE '%Sparrow Lounge%';
