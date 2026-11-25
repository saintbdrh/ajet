-- Merchandise shop: products and order requests.
--
-- Checkout is an order REQUEST, like a flight request: no payment is taken and nothing is confirmed until the team does it.
-- A price of NULL means "price on request" and stock NULL means "not tracked", so a product can be listed before its price
-- and stock are known. Names and descriptions are { "mn": "...", "en": "..." }. Variants are [{ "id", "label": { "mn", "en" } }].
-- The three starter products are placeholders (placeholder = 1) until the company supplies photos, prices and details.

CREATE TABLE shop_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9][a-z0-9-]{0,59}$'),
  name JSONB NOT NULL,
  description JSONB NOT NULL DEFAULT '{"mn": "", "en": ""}'::jsonb,
  image_key TEXT NOT NULL DEFAULT '' CHECK (length(image_key) <= 300),
  price_minor BIGINT CHECK (price_minor IS NULL OR price_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'MNT' CHECK (currency ~ '^[A-Z]{3}$'),
  stock INTEGER CHECK (stock IS NULL OR stock >= 0),
  variants JSONB NOT NULL DEFAULT '[]'::jsonb,
  published INTEGER NOT NULL DEFAULT 1 CHECK (published IN (0, 1)),
  placeholder INTEGER NOT NULL DEFAULT 0 CHECK (placeholder IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_by TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX shop_products_listing_idx ON shop_products (published, sort_order, created_at);

CREATE TABLE shop_orders (
  id TEXT PRIMARY KEY,
  idempotency_key UUID NOT NULL UNIQUE,
  locale TEXT NOT NULL CHECK (locale IN ('mn', 'en')),
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'confirmed', 'fulfilled', 'cancelled')),
  name TEXT NOT NULL CHECK (length(btrim(name)) BETWEEN 2 AND 80),
  phone TEXT NOT NULL CHECK (length(phone) BETWEEN 6 AND 30),
  email TEXT NOT NULL DEFAULT '' CHECK (length(email) <= 120),
  address TEXT NOT NULL DEFAULT '' CHECK (length(address) <= 400),
  note TEXT NOT NULL DEFAULT '' CHECK (length(note) <= 1000),
  -- What was asked for, with the product names and prices as they were at that moment: [{ productId, slug, name, variant, qty, unitMinor }].
  items JSONB NOT NULL,
  total_minor BIGINT CHECK (total_minor IS NULL OR total_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'MNT' CHECK (currency ~ '^[A-Z]{3}$'),
  staff_note TEXT NOT NULL DEFAULT '' CHECK (length(staff_note) <= 2000),
  updated_by TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX shop_orders_status_idx ON shop_orders (status, created_at DESC);

INSERT INTO shop_products (slug, name, description, published, placeholder, sort_order) VALUES
  ('cashmere-hat',
   '{"mn": "Дөрвөн улирлын ноолууран малгай", "en": "Four-season cashmere hat"}'::jsonb,
   '{"mn": "Дөрвөн улиралд өмсөх ноолууран малгай. Дэлгэрэнгүй мэдээллийг удахгүй нэмнэ.", "en": "A cashmere hat for all four seasons. Full details coming soon."}'::jsonb,
   1, 1, 10),
  ('summer-cap',
   '{"mn": "Зуны нарны халхавчтай малгай", "en": "Summer visor / baseball cap"}'::jsonb,
   '{"mn": "Зуны улиралд зориулсан нарны халхавчтай малгай. Дэлгэрэнгүй мэдээллийг удахгүй нэмнэ.", "en": "A light cap for summer. Full details coming soon."}'::jsonb,
   1, 1, 20),
  ('signal-whistle',
   '{"mn": "Титан аврах дохионы шүгэл", "en": "Titanium emergency signal whistle"}'::jsonb,
   '{"mn": "Яаралтай үед дохио өгөх титан шүгэл. Дэлгэрэнгүй мэдээллийг удахгүй нэмнэ.", "en": "A titanium whistle for emergency signalling. Full details coming soon."}'::jsonb,
   1, 1, 30);
