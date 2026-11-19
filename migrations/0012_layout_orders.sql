-- The order of cards and sections an editor arranged on the site (lib/layout-order.ts, admin: Edit the site).
-- One row per list. A list with no row (or an empty one) keeps the order written in the page's code.

CREATE TABLE layout_orders (
  scope TEXT PRIMARY KEY CHECK (scope ~ '^[a-z]+(\.[a-z]+)+$'),
  item_ids JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(item_ids) = 'array'),
  updated_by TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
