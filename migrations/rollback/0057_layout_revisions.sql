-- Undo 0057 (run by hand): drops the layout revisions and allows only the earlier entity types again.
DELETE FROM content_revisions WHERE entity_type = 'layout';
ALTER TABLE content_revisions DROP CONSTRAINT content_revisions_entity_type_check;
ALTER TABLE content_revisions ADD CONSTRAINT content_revisions_entity_type_check
  CHECK (entity_type IN ('copy', 'photo', 'price', 'aircraft', 'destination'));
DELETE FROM schema_migrations WHERE name = '0057_layout_revisions.sql';
