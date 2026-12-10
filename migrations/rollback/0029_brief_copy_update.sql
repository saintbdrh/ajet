-- Undo 0029 (run by hand): puts back the supplied 2,500+ flight-hours figure. The lounge rename is left as it is: "A-Jet Lounge"
-- is the client's chosen name, and text an editor wrote with it cannot be told apart from renamed text.
UPDATE site_copy SET value = '2,500+' WHERE key = 'fact4Value' AND btrim(value) = '10,000+';
DELETE FROM schema_migrations WHERE name = '0029_brief_copy_update.sql';
