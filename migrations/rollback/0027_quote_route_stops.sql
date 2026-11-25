-- Undo 0027 (run by hand): drops the structured route columns. origin/destination still hold every request's route as text, so no
-- request loses its route; only the per-stop details (custom landing descriptions, codes) and the return date column go.
ALTER TABLE quotes DROP CONSTRAINT IF EXISTS quotes_return_date_check;
ALTER TABLE quotes DROP CONSTRAINT IF EXISTS quotes_stops_shape;
ALTER TABLE quotes DROP CONSTRAINT IF EXISTS quotes_departure_shape;
ALTER TABLE quotes DROP COLUMN IF EXISTS return_date;
ALTER TABLE quotes DROP COLUMN IF EXISTS stops;
ALTER TABLE quotes DROP COLUMN IF EXISTS departure;
DELETE FROM schema_migrations WHERE name = '0027_quote_route_stops.sql';
