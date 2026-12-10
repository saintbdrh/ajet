-- Undo 0028 (run by hand): drops the schedule blocks and the booked time of confirmed flights. Requests keep their status,
-- date, time and assigned helicopter; only the schedule's time ranges and the manual / maintenance blocks go.
DROP TABLE IF EXISTS aircraft_blocks;
DROP INDEX IF EXISTS quotes_booked_idx;
ALTER TABLE quotes DROP CONSTRAINT IF EXISTS quotes_booked_range;
ALTER TABLE quotes DROP COLUMN IF EXISTS booked_until;
ALTER TABLE quotes DROP COLUMN IF EXISTS booked_from;
DELETE FROM schema_migrations WHERE name = '0028_flight_schedule.sql';
