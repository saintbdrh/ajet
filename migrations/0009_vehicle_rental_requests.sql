-- Vehicle rental joins the request types (request form "Машин түрээс" / "Vehicle rental").
-- Existing rows are unchanged; only the allowed values grow.
ALTER TABLE quotes DROP CONSTRAINT IF EXISTS quotes_service_check;
ALTER TABLE quotes ADD CONSTRAINT quotes_service_check
  CHECK (service IN ('charter', 'catering', 'photography', 'vehicle'));
