-- Charter requests with any departure in Mongolia and several destinations in order.
--
-- departure: the departure place as the form sent it, checked by the API (lib/flight-locations.ts: an administrative place rebuilt
--            from its codes, or a custom place with its region, landing description and notes). NULL for older requests.
-- stops:     the destinations in flight order (at most 8). The round-trip return is never stored here; it is derived.
--            Empty for older single-destination requests, which keep using origin/destination only.
-- return_date: the requested return day for a round trip (YYYY-MM-DD), not earlier than flight_date.
--
-- origin and destination are still filled for every request (destination lists the stops joined by " → "), so the admin
-- screens, emails and reports that read them keep working unchanged.

ALTER TABLE quotes ADD COLUMN IF NOT EXISTS departure JSONB;
ALTER TABLE quotes ADD COLUMN IF NOT EXISTS stops JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE quotes ADD COLUMN IF NOT EXISTS return_date TEXT;

ALTER TABLE quotes ADD CONSTRAINT quotes_departure_shape CHECK (departure IS NULL OR jsonb_typeof(departure) = 'object');
ALTER TABLE quotes ADD CONSTRAINT quotes_stops_shape CHECK (jsonb_typeof(stops) = 'array' AND jsonb_array_length(stops) <= 8);
ALTER TABLE quotes ADD CONSTRAINT quotes_return_date_check CHECK (
  return_date IS NULL OR (return_date ~ '^\d{4}-\d{2}-\d{2}$' AND return_date >= flight_date)
);
