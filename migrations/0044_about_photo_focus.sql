-- The About page photo (slot "corporate", migration 0041) was centred 60% down. On wide screens the band shows only the middle of the
-- photo, which cut off the helicopter's skids and the pilot. 90% keeps them in view; the city still shows above (22 December 2026).
-- Only the value 0041 set changes: a focus point staff chose on the Photos screen stays as it is.
UPDATE media_slots SET focal_y = 90, updated_at = CURRENT_TIMESTAMP
WHERE slot_key = 'corporate' AND image_key = '/img/ajet/ec145-ub-helipad-pilot.webp'
  AND focal_x = 55 AND focal_y = 60 AND updated_by = 'migration';
