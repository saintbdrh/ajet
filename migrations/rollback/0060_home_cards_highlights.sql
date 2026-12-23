-- Undo 0060 (run by hand): removes the facts staff added to the aircraft band. Take a backup first (npm run db:dump).
DELETE FROM home_cards WHERE list = 'highlights';
ALTER TABLE home_cards DROP CONSTRAINT IF EXISTS home_cards_list_check;
ALTER TABLE home_cards ADD CONSTRAINT home_cards_list_check CHECK (list IN ('destinations', 'stats'));
DELETE FROM schema_migrations WHERE name = '0060_home_cards_highlights.sql';
