-- Services (the home page's Services tiles and their pages /services/<id>): what an editor changed on the admin Services screen.
-- The eight services themselves are built in (lib/charter-services.ts); a row here only overrides one of them. content is the whole
-- edited version (title, tagline, text, photo or film, gallery, facts, lists, page text), or NULL for the built-in wording.
-- published = 0 hides the tile, the page and the footer link. sort_order is the place in the list (lower first).
CREATE TABLE IF NOT EXISTS charter_services (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  content JSONB CHECK (content IS NULL OR jsonb_typeof(content) = 'object'),
  published INTEGER NOT NULL DEFAULT 1 CHECK (published IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_by TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
