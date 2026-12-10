-- Undo 0031 (run by hand): drops the landing points staff linked to requests. Requests keep everything else.
ALTER TABLE quotes DROP CONSTRAINT IF EXISTS quotes_landing_label_length;
ALTER TABLE quotes DROP CONSTRAINT IF EXISTS quotes_landing_point;
ALTER TABLE quotes DROP COLUMN IF EXISTS landing_label;
ALTER TABLE quotes DROP COLUMN IF EXISTS landing_lng;
ALTER TABLE quotes DROP COLUMN IF EXISTS landing_lat;
DELETE FROM schema_migrations WHERE name = '0031_quote_landing_point.sql';
