-- Undo 0063: take Kherkhluur out of the Khagiin Khar Lake tour and close the gap.

DELETE FROM route_stops WHERE route_id = 'khagiin-khar' AND name_mn = 'Хэрхлүүр' AND position = 4;
UPDATE route_stops SET position = position - 1
WHERE route_id = 'khagiin-khar' AND position >= 5
  AND NOT EXISTS (SELECT 1 FROM route_stops WHERE route_id = 'khagiin-khar' AND position = 4);
