-- Undo 0033 (run by hand): only forgets that it ran. The spelling is left as "Лоунж": it is the client's choice, and text an
-- editor wrote with it cannot be told apart from text this migration changed.
DELETE FROM schema_migrations WHERE name = '0033_lounge_mongolian_name.sql';
