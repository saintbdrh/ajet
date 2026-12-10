-- Undo 0037 (run by hand): drops every edit made on the admin Services screen; the site goes back to the built-in services.
-- Take a backup first (npm run db:dump).
DROP TABLE IF EXISTS charter_services;
DELETE FROM schema_migrations WHERE name = '0037_charter_services.sql';
