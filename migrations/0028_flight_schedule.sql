-- The flight schedule: when each helicopter is booked or blocked.
--
-- booked_from / booked_until on quotes: the time a confirmed flight holds its helicopter (assigned_aircraft_id). Set by the
--   dispatcher when confirming (lib/quote-workflow.ts), checked there so one helicopter is never booked twice. Only rows with
--   status 'confirmed' or 'completed' hold their time, so closing (cancelling) a request frees it with no further step.
-- aircraft_blocks: time a helicopter cannot be booked, entered on the admin Schedule screen: a manual block or a planned
--   maintenance / inspection window. aircraft_id NULL blocks every helicopter (a closed day).
--
-- Times are stored as TIMESTAMPTZ; the screens read and write Ulaanbaatar time (UTC+8, no daylight saving).

ALTER TABLE quotes ADD COLUMN IF NOT EXISTS booked_from TIMESTAMPTZ;
ALTER TABLE quotes ADD COLUMN IF NOT EXISTS booked_until TIMESTAMPTZ;
ALTER TABLE quotes ADD CONSTRAINT quotes_booked_range CHECK (
  (booked_from IS NULL AND booked_until IS NULL) OR (booked_from IS NOT NULL AND booked_until IS NOT NULL AND booked_until > booked_from)
);
CREATE INDEX IF NOT EXISTS quotes_booked_idx ON quotes (assigned_aircraft_id, booked_from, booked_until)
  WHERE booked_from IS NOT NULL AND status IN ('confirmed', 'completed');

-- Flights confirmed before this migration hold the daylight hours of their days (07:00 to 19:00, through the return day).
UPDATE quotes SET
  booked_from = ((flight_date || ' ' || CASE WHEN flight_time ~ '^\d{2}:\d{2}$' THEN flight_time ELSE '07:00' END || ':00+08'))::timestamptz,
  booked_until = ((coalesce(return_date, flight_date) || ' 19:00:00+08'))::timestamptz
WHERE status IN ('confirmed', 'completed') AND booked_from IS NULL AND flight_date ~ '^\d{4}-\d{2}-\d{2}$'
  AND ((flight_date || ' ' || CASE WHEN flight_time ~ '^\d{2}:\d{2}$' THEN flight_time ELSE '07:00' END || ':00+08'))::timestamptz
    < ((coalesce(return_date, flight_date) || ' 19:00:00+08'))::timestamptz;

CREATE TABLE IF NOT EXISTS aircraft_blocks (
  id TEXT PRIMARY KEY,
  aircraft_id TEXT REFERENCES aircraft(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('block', 'maintenance')),
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  note TEXT NOT NULL DEFAULT '' CHECK (length(note) <= 300),
  created_by TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (ends_at > starts_at)
);
CREATE INDEX IF NOT EXISTS aircraft_blocks_range_idx ON aircraft_blocks (starts_at, ends_at);
