-- The client spells "Lounge" in Mongolian as "Лоунж" (not "Лаунж", and not the English word). Saved Mongolian text from the Text
-- screen is moved to the new spelling so it matches the built-in defaults. The suffix after the word follows the vowel: лаунжтай → лоунжтой.
UPDATE site_copy SET value = replace(value, 'лаунжтай', 'лоунжтой') WHERE locale = 'mn' AND value LIKE '%лаунжтай%';
UPDATE site_copy SET value = replace(replace(replace(value, 'Лаунж', 'Лоунж'), 'лаунж', 'лоунж'), 'ЛАУНЖ', 'ЛОУНЖ')
  WHERE locale = 'mn' AND (value LIKE '%Лаунж%' OR value LIKE '%лаунж%' OR value LIKE '%ЛАУНЖ%');
UPDATE site_copy SET value = replace(value, 'A-Jet Lounge', 'A-Jet Лоунж') WHERE locale = 'mn' AND value LIKE '%A-Jet Lounge%';
