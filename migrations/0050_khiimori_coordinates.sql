-- The Khiimori helipad's position, for the map its home page card opens: the concrete circle marked H beside the road, 22nd khoroo,
-- Khan-Uul district, read from satellite imagery at the spot Google Maps lists as "Khiimori Helipad by Orange Air".
-- Coordinates already entered on the admin Routes screen are kept.
UPDATE route_places SET latitude = 47.88648, longitude = 106.87154, updated_at = CURRENT_TIMESTAMP
WHERE id = 'khiimori' AND kind = 'landing_site' AND latitude IS NULL;
