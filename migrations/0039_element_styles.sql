-- Per-element visual adjustments published from the on-site editor.
CREATE TABLE element_styles (
  page TEXT NOT NULL CHECK (page = '/' OR page ~ '^(/[A-Za-z0-9_-]+)+$'),
  target TEXT NOT NULL CHECK (length(target) <= 240),
  style JSONB NOT NULL CHECK (jsonb_typeof(style) = 'object'),
  updated_by TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (page, target)
);
