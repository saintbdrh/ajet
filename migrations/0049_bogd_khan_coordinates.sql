-- The Bogd Khan heliport's position, for the map its home page card opens: 47°54'02"N 106°54'37"E, the heliport reference point in the
-- Mongolian AIP (AD 3, ZMBK, https://ais.mn). Coordinates already entered on the admin Routes screen are kept.
UPDATE route_places SET latitude = 47.90056, longitude = 106.91028, updated_at = CURRENT_TIMESTAMP
WHERE id = 'bogd-khan' AND kind = 'landing_site' AND latitude IS NULL;
