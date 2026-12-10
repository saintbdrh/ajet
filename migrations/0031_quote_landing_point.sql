-- The landing point of a request, set by staff on the admin Coordinates screen (client brief 10.2): a point found on the map and
-- linked to the booking. All three NULL until set; latitude and longitude are set together. A reference for the flight team, not an
-- approved landing site.
ALTER TABLE quotes ADD COLUMN IF NOT EXISTS landing_lat DOUBLE PRECISION;
ALTER TABLE quotes ADD COLUMN IF NOT EXISTS landing_lng DOUBLE PRECISION;
ALTER TABLE quotes ADD COLUMN IF NOT EXISTS landing_label TEXT;
ALTER TABLE quotes ADD CONSTRAINT quotes_landing_point CHECK (
  (landing_lat IS NULL AND landing_lng IS NULL)
  OR (landing_lat BETWEEN -90 AND 90 AND landing_lng BETWEEN -180 AND 180)
);
ALTER TABLE quotes ADD CONSTRAINT quotes_landing_label_length CHECK (landing_label IS NULL OR length(landing_label) <= 120);
