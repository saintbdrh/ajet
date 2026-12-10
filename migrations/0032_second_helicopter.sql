-- A group of 9 to 16 people flies in both helicopters (each seats 8; one request of up to 8 people takes one helicopter). The
-- dispatcher picks the second helicopter when confirming; it holds the same booked time as the first (booked_from / booked_until,
-- migration 0028), so availability and double-booking checks read both columns (lib/availability.ts).
ALTER TABLE quotes ADD COLUMN IF NOT EXISTS second_aircraft_id TEXT REFERENCES aircraft(id) ON DELETE SET NULL;
ALTER TABLE quotes ADD CONSTRAINT quotes_second_aircraft_distinct
  CHECK (second_aircraft_id IS NULL OR (assigned_aircraft_id IS NOT NULL AND second_aircraft_id <> assigned_aircraft_id));
CREATE INDEX IF NOT EXISTS quotes_booked_second_idx ON quotes (second_aircraft_id, booked_from, booked_until)
  WHERE second_aircraft_id IS NOT NULL;
