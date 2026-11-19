-- Routes: the places, routes and tours the public site offers, editable from the admin instead of living in the code.
--
--  * route_places: reference places the planner and the home bar offer (with coordinates) and the city landing sites the
--    airport express offers (a site needs no coordinates, because none have been verified).
--  * routes: named routes (kind 'standard') optionally linked to an internal price (pricing_items), and tours (kind 'tour')
--    with a published package price and an ordered list of stops (route_stops).
--
-- Everything below is seeded from what was in the code (lib/planner.ts, lib/experiences.ts, lib/lake-tour.ts), so the site
-- looks the same until someone edits it. Detailed places with photos stay in `destinations`.

CREATE TABLE route_places (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-z0-9][a-z0-9-]{1,39}$'),
  kind TEXT NOT NULL CHECK (kind IN ('planner', 'landing_site')),
  name_mn TEXT NOT NULL CHECK (length(btrim(name_mn)) BETWEEN 1 AND 120),
  name_en TEXT NOT NULL CHECK (length(btrim(name_en)) BETWEEN 1 AND 120),
  latitude DOUBLE PRECISION CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180),
  is_published INTEGER NOT NULL DEFAULT 1 CHECK (is_published IN (0, 1)),
  order_index INTEGER NOT NULL DEFAULT 0,
  updated_by TEXT NOT NULL DEFAULT 'migration',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT route_places_coordinates_pair CHECK ((latitude IS NULL) = (longitude IS NULL)),
  -- A place the planner measures distances to must have coordinates.
  CONSTRAINT route_places_planner_needs_coordinates CHECK (kind <> 'planner' OR latitude IS NOT NULL)
);

INSERT INTO route_places (id, kind, name_mn, name_en, latitude, longitude, order_index) VALUES
  ('ub', 'planner', 'Улаанбаатар', 'Ulaanbaatar', 47.92, 106.92, 10),
  ('terelj', 'planner', 'Тэрэлж', 'Terelj', 47.95, 107.45, 20),
  ('khuvsgul', 'planner', 'Хөвсгөл', 'Khuvsgul', 50.45, 100.16, 30),
  ('gobi', 'planner', 'Говь', 'Gobi', 43.57, 104.42, 40),
  ('bogd-khan', 'landing_site', 'Богд хан хэлипорт (ZMBK)', 'Bogd Khan Heliport (ZMBK)', NULL, NULL, 10),
  ('khiimori', 'landing_site', 'Хийморь нисдэг тэрэгний буултын талбай', 'Khiimori Helipad', NULL, NULL, 20),
  ('baga-tenger', 'landing_site', 'Бага тэнгэр нисдэг тэрэгний буултын талбай', 'Baga Tenger Helipad', NULL, NULL, 30);

CREATE TABLE routes (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-z0-9][a-z0-9-]{1,39}$'),
  kind TEXT NOT NULL CHECK (kind IN ('standard', 'tour')),
  name_mn TEXT NOT NULL CHECK (length(btrim(name_mn)) BETWEEN 1 AND 160),
  name_en TEXT NOT NULL CHECK (length(btrim(name_en)) BETWEEN 1 AND 160),
  -- A standard route runs between two planner places; deleting a place leaves the route without it (it is then not shown).
  from_place TEXT REFERENCES route_places(id) ON DELETE SET NULL,
  to_place TEXT REFERENCES route_places(id) ON DELETE SET NULL,
  flight_minutes INTEGER CHECK (flight_minutes IS NULL OR flight_minutes BETWEEN 1 AND 2000),
  note_mn TEXT NOT NULL DEFAULT '' CHECK (length(note_mn) <= 600),
  note_en TEXT NOT NULL DEFAULT '' CHECK (length(note_en) <= 600),
  -- The internal price (Prices screen) this route uses, and whether visitors may see it.
  pricing_item_id TEXT REFERENCES pricing_items(id) ON DELETE SET NULL,
  show_price INTEGER NOT NULL DEFAULT 0 CHECK (show_price IN (0, 1)),
  -- A tour's published package price: the total for a party of package_party people.
  package_price_minor BIGINT CHECK (package_price_minor IS NULL OR package_price_minor > 0),
  package_currency TEXT CHECK (package_currency IS NULL OR package_currency IN ('MNT', 'USD')),
  package_party INTEGER CHECK (package_party IS NULL OR package_party BETWEEN 1 AND 50),
  notice_mn TEXT NOT NULL DEFAULT '' CHECK (length(notice_mn) <= 400),
  notice_en TEXT NOT NULL DEFAULT '' CHECK (length(notice_en) <= 400),
  is_published INTEGER NOT NULL DEFAULT 1 CHECK (is_published IN (0, 1)),
  order_index INTEGER NOT NULL DEFAULT 0,
  updated_by TEXT NOT NULL DEFAULT 'migration',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT routes_package_complete CHECK ((package_price_minor IS NULL) = (package_currency IS NULL) AND (package_price_minor IS NULL) = (package_party IS NULL))
);

-- The stops of a tour, in order. `variant` marks the stops that depend on the starting choice (the Tuul River area or central
-- Ulaanbaatar for the lake tour); a stop with no variant is part of every version.
CREATE TABLE route_stops (
  id BIGSERIAL PRIMARY KEY,
  route_id TEXT NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position BETWEEN 1 AND 30),
  variant TEXT CHECK (variant IS NULL OR variant ~ '^[a-z0-9][a-z0-9-]{0,19}$'),
  name_mn TEXT NOT NULL CHECK (length(btrim(name_mn)) BETWEEN 1 AND 120),
  name_en TEXT NOT NULL CHECK (length(btrim(name_en)) BETWEEN 1 AND 120)
);
CREATE INDEX route_stops_route_idx ON route_stops (route_id, position);

-- The Khagiin Khar Lake tour as published today: USD 10,500 for a party of 8.
INSERT INTO routes (id, kind, name_mn, name_en, package_price_minor, package_currency, package_party, notice_mn, notice_en, order_index)
VALUES ('khagiin-khar', 'tour', 'Хагийн Хар нуурын нисдэг тэрэгний аялал', 'Khagiin Khar Lake helicopter tour', 1050000, 'USD', 8,
  'Аялал эхлэхээс 2–3 хоногийн өмнө захиалгаа баталгаажуулна уу.', 'Please confirm your booking 2–3 days before the tour begins.', 10);
INSERT INTO route_stops (route_id, position, variant, name_mn, name_en) VALUES
  ('khagiin-khar', 1, NULL, 'ZMUB (Улаанбаатар)', 'ZMUB (Ulaanbaatar)'),
  ('khagiin-khar', 2, 'tuul', 'Туул голын орчим', 'Tuul River area'),
  ('khagiin-khar', 2, 'city', 'Улаанбаатар хотын төв', 'Central Ulaanbaatar'),
  ('khagiin-khar', 3, NULL, 'Естийн рашаан', 'Yestiin hot springs'),
  ('khagiin-khar', 4, NULL, 'Минж голын орчим', 'Minj River area'),
  ('khagiin-khar', 5, NULL, 'Хагийн Хар нуур', 'Khagiin Khar Lake'),
  ('khagiin-khar', 6, 'tuul', 'Туул голын орчим', 'Tuul River area'),
  ('khagiin-khar', 6, 'city', 'Улаанбаатар хотын төв', 'Central Ulaanbaatar'),
  ('khagiin-khar', 7, NULL, 'ZMUB', 'ZMUB');
