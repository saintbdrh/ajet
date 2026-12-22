-- The medical partner's name is SOS Medica Mongolia (SOS Медика Монгол in Mongolian), not "SOS Medical" (client, December 2026).
-- The built-in wording was corrected in code; this corrects the copies already saved: the medical flights blog post from migration
-- 0036, and any service or site wording staff saved with the old name. The Mongolian forms with an ending are replaced first
-- ("SOS Medical-ийн" becomes "SOS Медика Монголын"), then the English name. Text without the old name is left as it is.
UPDATE blog_posts SET
  body_mn = replace(body_mn, 'SOS Medical', 'SOS Медика Монгол'),
  body_en = replace(body_en, 'SOS Medical', 'SOS Medica Mongolia'),
  updated_at = CURRENT_TIMESTAMP
WHERE body_mn LIKE '%SOS Medical%' OR body_en LIKE '%SOS Medical%';

UPDATE site_copy SET value = replace(replace(value, 'SOS Medical-ийн', 'SOS Медика Монголын'), 'SOS Medical', 'SOS Медика Монгол')
WHERE locale = 'mn' AND value LIKE '%SOS Medical%';
UPDATE site_copy SET value = replace(value, 'SOS Medical', 'SOS Medica Mongolia')
WHERE locale = 'en' AND value LIKE '%SOS Medical%';

-- A saved service holds both languages in one JSON document: the Mongolian phrases are matched by the words around the name.
UPDATE charter_services SET content = replace(replace(replace(replace(content::text,
    'SOS Medical-ийн', 'SOS Медика Монголын'),
    'SOS Medical болон', 'SOS Медика Монгол болон'),
    'SOS Medical эсвэл', 'SOS Медика Монгол эсвэл'),
    'SOS Medical', 'SOS Medica Mongolia')::jsonb,
  updated_at = CURRENT_TIMESTAMP
WHERE content::text LIKE '%SOS Medical%';
