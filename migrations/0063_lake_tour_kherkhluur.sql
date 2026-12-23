-- Khagiin Khar Lake tour: Kherkhluur added between Yestii hot springs and the Minj River area (client, 23 December 2026).
-- Runs once: nothing changes when the tour already has a Kherkhluur stop.

UPDATE route_stops SET position = position + 1
WHERE route_id = 'khagiin-khar' AND position >= 4
  AND NOT EXISTS (SELECT 1 FROM route_stops WHERE route_id = 'khagiin-khar' AND name_mn = 'Хэрхлүүр');

INSERT INTO route_stops (route_id, position, variant, name_mn, name_en)
SELECT 'khagiin-khar', 4, NULL, 'Хэрхлүүр', 'Kherkhluur'
WHERE EXISTS (SELECT 1 FROM route_stops WHERE route_id = 'khagiin-khar')
  AND NOT EXISTS (SELECT 1 FROM route_stops WHERE route_id = 'khagiin-khar' AND name_mn = 'Хэрхлүүр');
