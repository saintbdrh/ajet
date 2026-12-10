-- Plan your journey shows every place the site names (December 2026): the airport, Tsonjin Boldog, the lake tour, the
-- resorts and the classic destinations, then the aimag centres. Coordinates from OpenStreetMap (Nominatim), December 2026.
-- They are reference points for distance, not approved landing sites: the team confirms every landing. Editors can rename,
-- move, hide or reorder them on the admin Routes screen; a place an editor already created with the same id is left alone.
INSERT INTO route_places (id, kind, name_mn, name_en, latitude, longitude, order_index) VALUES
  ('chinggis-airport', 'planner', 'Чингис хаан нисэх буудал', 'Chinggis Khaan International Airport', 47.647, 106.82, 50),
  ('tsonjin-boldog', 'planner', 'Цонжин Болдог', 'Tsonjin Boldog', 47.8081, 107.5298, 60),
  ('khagiin-khar', 'planner', 'Хагийн хар нуур', 'Khagiin Khar Lake', 48.4104, 107.9133, 70),
  ('kharkhorin', 'planner', 'Хархорин', 'Kharkhorin', 47.1975, 102.8238, 80),
  ('orkhon-waterfall', 'planner', 'Орхоны хүрхрээ', 'Orkhon Waterfall', 46.7874, 101.9602, 90),
  ('khongoryn-els', 'planner', 'Хонгорын элс', 'Khongoryn Els', 43.7708, 102.1719, 100),
  ('toilogt', 'planner', 'Тойлогт', 'Toilogt Camp', 50.6553, 100.2536, 110),
  ('baatarvan', 'planner', 'Баатарван амралт', 'Baatarvan Resort', 49.3791, 102.8585, 120),
  ('erdenet', 'planner', 'Эрдэнэт', 'Erdenet', 49.0276, 104.0444, 130),
  ('darkhan', 'planner', 'Дархан', 'Darkhan', 49.4867, 105.9228, 140),
  ('zuunmod', 'planner', 'Зуунмод', 'Zuunmod', 47.7083, 106.9545, 150),
  ('tsetserleg', 'planner', 'Цэцэрлэг', 'Tsetserleg', 47.4769, 101.4542, 160),
  ('bulgan', 'planner', 'Булган', 'Bulgan', 48.8125, 103.5347, 170),
  ('moron', 'planner', 'Мөрөн', 'Murun', 49.6342, 100.1625, 180),
  ('sukhbaatar', 'planner', 'Сүхбаатар', 'Sukhbaatar', 50.2314, 106.2078, 190),
  ('arvaikheer', 'planner', 'Арвайхээр', 'Arvaikheer', 46.2639, 102.775, 200),
  ('bayankhongor', 'planner', 'Баянхонгор', 'Bayankhongor', 46.1944, 100.7181, 210),
  ('mandalgovi', 'planner', 'Мандалговь', 'Mandalgovi', 45.7625, 106.2708, 220),
  ('choir', 'planner', 'Чойр', 'Choir', 46.3581, 108.3616, 230),
  ('sainshand', 'planner', 'Сайншанд', 'Sainshand', 44.8917, 110.14, 240),
  ('chinggis-city', 'planner', 'Чингис хот', 'Chinggis City', 47.3194, 110.6556, 250),
  ('baruun-urt', 'planner', 'Баруун-Урт', 'Baruun-Urt', 46.6806, 113.2792, 260),
  ('choibalsan', 'planner', 'Чойбалсан', 'Choibalsan', 48.0706, 114.5228, 270),
  ('uliastai', 'planner', 'Улиастай', 'Uliastai', 47.7417, 96.8444, 280),
  ('altai', 'planner', 'Алтай', 'Altai', 46.3722, 96.2583, 290),
  ('khovd', 'planner', 'Ховд', 'Khovd', 48.0056, 91.6419, 300),
  ('ulaangom', 'planner', 'Улаангом', 'Ulaangom', 49.9811, 92.0667, 310),
  ('olgii', 'planner', 'Өлгий', 'Ulgii', 48.9683, 89.9625, 320)
ON CONFLICT (id) DO NOTHING;
