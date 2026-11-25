-- The fourth figure of the home page's numbers band, as supplied by the company: 2,500+ flight hours. Edited on the Text screen
-- like the other facts. A value an editor already saved stays; a blank one (which the site treats as unset) is filled in.

INSERT INTO site_copy (locale, key, value) VALUES
  ('en', 'fact4Value', '2,500+'),
  ('en', 'fact4Label', 'flight hours'),
  ('mn', 'fact4Value', '2,500+'),
  ('mn', 'fact4Label', 'нислэгийн цаг')
ON CONFLICT (locale, key) DO UPDATE SET value = EXCLUDED.value WHERE btrim(site_copy.value) = '';
