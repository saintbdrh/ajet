-- Arranging and hiding the home page's sections (admin: Website editor -> Sections, lib/layout-order.ts "home.sections") is recorded in
-- the change history like text and photos, so an earlier arrangement can be restored. entity_id is the list's scope, for example
-- "home.sections"; the snapshot holds { order, hidden } before and after.

ALTER TABLE content_revisions DROP CONSTRAINT content_revisions_entity_type_check;
ALTER TABLE content_revisions ADD CONSTRAINT content_revisions_entity_type_check
  CHECK (entity_type IN ('copy', 'photo', 'price', 'aircraft', 'destination', 'layout'));
