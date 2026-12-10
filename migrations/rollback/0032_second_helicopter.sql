-- Undo 0032 (run by hand): drops the second helicopter of large-group bookings. Those bookings keep their first helicopter.
DROP INDEX IF EXISTS quotes_booked_second_idx;
ALTER TABLE quotes DROP CONSTRAINT IF EXISTS quotes_second_aircraft_distinct;
ALTER TABLE quotes DROP COLUMN IF EXISTS second_aircraft_id;
DELETE FROM schema_migrations WHERE name = '0032_second_helicopter.sql';
