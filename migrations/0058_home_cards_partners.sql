-- Phase 2 of the admin content work (December 2026): cards staff add to the home page, partners staff add, the partner a blog post is
-- about, and a photo for each landing site. Built-in cards and partners stay in code (lib/home-cards.ts, lib/partners.ts); these rows
-- only add to them. Every change is a content revision (entity types 'card' and 'partner').

-- Cards added on the website editor: a Popular Destinations panel or a figure in the home figures band. Their place and shown/hidden
-- state are kept with the list's order in layout_orders (home.destinations, home.stats), like the built-in cards.
CREATE TABLE IF NOT EXISTS home_cards (
  id TEXT PRIMARY KEY CHECK (id ~ '^card-[a-z0-9]{6,24}$'),
  list TEXT NOT NULL CHECK (list IN ('destinations', 'stats')),
  content JSONB NOT NULL CHECK (jsonb_typeof(content) = 'object'),
  created_by TEXT NOT NULL DEFAULT '',
  updated_by TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS home_cards_list_idx ON home_cards (list, created_at);

-- Partners added on the admin Blog screen (name, what they do, logo). The built-in partners (lib/partners.ts) cannot be replaced here,
-- so their ids are refused by the API.
CREATE TABLE IF NOT EXISTS partners (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-z0-9][a-z0-9-]{1,39}$'),
  content JSONB NOT NULL CHECK (jsonb_typeof(content) = 'object'),
  created_by TEXT NOT NULL DEFAULT '',
  updated_by TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- The partner a blog post is about (a built-in id or a partners row). Such a post is shown in the home page's Partners section with the
-- partner's logo. NULL: an ordinary post, in the Blog section.
ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS partner_id TEXT CHECK (partner_id IS NULL OR partner_id ~ '^[a-z0-9][a-z0-9-]{1,39}$');
-- The built-in partner posts (migration 0046) get the partner the code gave them (lib/partners.ts partnerPosts); from now on the column
-- alone decides, so staff can also turn one into an ordinary post.
UPDATE blog_posts SET partner_id = v.partner FROM (VALUES
  ('partner-miat', 'miat'), ('partner-intermed', 'intermed'), ('partner-sos-medica', 'sos'), ('partner-march-nine', 'march-nine'),
  ('partner-apollo', 'apollo'), ('partner-mongol-tour', 'mongol-tour'), ('resort-butele', 'butele'), ('resort-baatarvan', 'baatarvan'),
  ('resort-caravan', 'caravan'), ('resort-toilogt', 'toilogt')
) AS v(id, partner) WHERE blog_posts.id = v.id AND blog_posts.partner_id IS NULL;

-- A photo for each landing site on the home page's Helipads cards; NULL keeps the shared home-pad photos.
ALTER TABLE route_places ADD COLUMN IF NOT EXISTS image_key TEXT;
ALTER TABLE route_places ADD COLUMN IF NOT EXISTS focal_x INTEGER NOT NULL DEFAULT 50 CHECK (focal_x BETWEEN 0 AND 100);
ALTER TABLE route_places ADD COLUMN IF NOT EXISTS focal_y INTEGER NOT NULL DEFAULT 50 CHECK (focal_y BETWEEN 0 AND 100);

ALTER TABLE content_revisions DROP CONSTRAINT content_revisions_entity_type_check;
ALTER TABLE content_revisions ADD CONSTRAINT content_revisions_entity_type_check
  CHECK (entity_type IN ('copy', 'photo', 'price', 'aircraft', 'destination', 'layout', 'card', 'partner'));
