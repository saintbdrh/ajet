-- Undo 0058 (run by hand): drops the cards and partners staff added, the blog posts' partner choice and the landing-site photos.
-- Take a backup first (npm run db:dump).
DELETE FROM content_revisions WHERE entity_type IN ('card', 'partner');
ALTER TABLE content_revisions DROP CONSTRAINT content_revisions_entity_type_check;
ALTER TABLE content_revisions ADD CONSTRAINT content_revisions_entity_type_check
  CHECK (entity_type IN ('copy', 'photo', 'price', 'aircraft', 'destination', 'layout'));
ALTER TABLE route_places DROP COLUMN IF EXISTS image_key, DROP COLUMN IF EXISTS focal_x, DROP COLUMN IF EXISTS focal_y;
ALTER TABLE blog_posts DROP COLUMN IF EXISTS partner_id;
DROP TABLE IF EXISTS partners;
DROP TABLE IF EXISTS home_cards;
DELETE FROM schema_migrations WHERE name = '0058_home_cards_partners.sql';
