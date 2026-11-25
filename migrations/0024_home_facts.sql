-- The first three facts of the home page's numbers band, as supplied by the company: 25 years of experience, 2 twin-engine
-- helicopters, up to 8 passengers. Each is a number over a short caption and is edited on the Text screen like any other text.
--
-- Nothing is overwritten: a value an editor already saved stays. Total flight hours is not seeded; it stays blank (and the band
-- shows nothing for it) until the company has a verified figure.

INSERT INTO site_copy (locale, key, value) VALUES
  ('en', 'fact1Value', '25'),
  ('en', 'fact1Label', 'years of experience'),
  ('en', 'fact2Value', '2'),
  ('en', 'fact2Label', 'twin-engine helicopters'),
  ('en', 'fact3Value', '8'),
  ('en', 'fact3Label', 'passengers at most, confirmed per aircraft'),
  ('mn', 'fact1Value', '25'),
  ('mn', 'fact1Label', 'жилийн туршлага'),
  ('mn', 'fact2Value', '2'),
  ('mn', 'fact2Label', 'хоёр хөдөлгүүртэй нисдэг тэрэг'),
  ('mn', 'fact3Value', '8'),
  ('mn', 'fact3Label', 'хүртэл зорчигч, нисдэг тэрэг бүрээр баталгаажна')
ON CONFLICT (locale, key) DO NOTHING;
