-- The home numbers band, updated to the four figures the company asked for: "25+ years of experience", "2 twin-engine helicopters",
-- "100% flight record" and the total flight hours. The hours are not stored here: they are counted from the recorded flights and
-- appear on their own once there are any.
--
-- Only the values seeded by migration 0024 are changed (the third fact was "8 passengers"); anything an editor changed since is kept.

UPDATE site_copy SET value = '25+' WHERE key = 'fact1Value' AND value = '25';
UPDATE site_copy SET value = '100%' WHERE key = 'fact3Value' AND value = '8';
UPDATE site_copy SET value = 'flight record' WHERE key = 'fact3Label' AND locale = 'en' AND value = 'passengers at most, confirmed per aircraft';
UPDATE site_copy SET value = 'нислэгийн амжилт' WHERE key = 'fact3Label' AND locale = 'mn' AND value = 'хүртэл зорчигч, нисдэг тэрэг бүрээр баталгаажна';
