-- Website tools in the admin: search titles per page, an announcement banner, and hiding sections.
--
-- page_seo: the title and description search engines and link previews show for one public page in one language. Blank
-- means "use the page's built-in text". site_banner: one announcement shown above the header on every public page while
-- it is switched on (and, if set, between its start and end). layout_orders.hidden_ids: items of an arrangeable list that
-- the editor has hidden; they come back when shown again, and an id the page no longer renders is ignored.

CREATE TABLE page_seo (
  path TEXT NOT NULL CHECK (path = '' OR path ~ '^(/[a-z0-9-]+)+$'),
  locale TEXT NOT NULL CHECK (locale IN ('mn', 'en')),
  title TEXT NOT NULL DEFAULT '' CHECK (length(title) <= 120),
  description TEXT NOT NULL DEFAULT '' CHECK (length(description) <= 320),
  updated_by TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (path, locale)
);

CREATE TABLE site_banner (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  active INTEGER NOT NULL DEFAULT 0 CHECK (active IN (0, 1)),
  text_mn TEXT NOT NULL DEFAULT '' CHECK (length(text_mn) <= 240),
  text_en TEXT NOT NULL DEFAULT '' CHECK (length(text_en) <= 240),
  link_url TEXT NOT NULL DEFAULT '' CHECK (link_url = '' OR link_url ~ '^(/[^/\\]|/$|https://)'),
  link_mn TEXT NOT NULL DEFAULT '' CHECK (length(link_mn) <= 60),
  link_en TEXT NOT NULL DEFAULT '' CHECK (length(link_en) <= 60),
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  updated_by TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (starts_at IS NULL OR ends_at IS NULL OR starts_at < ends_at)
);

ALTER TABLE layout_orders ADD COLUMN hidden_ids JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(hidden_ids) = 'array');
