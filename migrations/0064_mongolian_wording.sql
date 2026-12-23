-- Mongolian wording pass (23 December 2026): spelling, names that did not match the rest of the site, and a staff note that
-- was showing to visitors. The built-in wording changes in code; this updates the same lines where they were saved from the
-- admin (Text screen, Services screen, planner places). Only the exact old wording is replaced, so text staff have since
-- rewritten stays as it is.

UPDATE site_copy SET value = 'Хагийн Хар нуурын нислэг', updated_at = CURRENT_TIMESTAMP
WHERE locale = 'mn' AND key = 'homeLakeTitle' AND value = 'Хагийн хар нуурын нислэг';
UPDATE site_copy SET value = 'Улаанбаатар дахь буух талбай.', updated_at = CURRENT_TIMESTAMP
WHERE locale = 'mn' AND key = 'padsTitle' AND value = 'Улаанбаатар дахь буултын талбай.';
UPDATE site_copy SET value = 'Манай үйлчилгээ', updated_at = CURRENT_TIMESTAMP
WHERE locale = 'mn' AND key = 'charterSectionTitle' AND value = 'Нислэгийн түгээмэл үйлчилгээнүүд';

UPDATE route_places SET name_mn = 'Хагийн Хар нуур', updated_at = CURRENT_TIMESTAMP
WHERE id = 'khagiin-khar' AND name_mn = 'Хагийн хар нуур';
UPDATE route_places SET name_mn = replace(name_mn, 'нисдэг тэрэгний буултын талбай', 'нисдэг тэрэгний буух талбай'), updated_at = CURRENT_TIMESTAMP
WHERE id IN ('khiimori', 'baga-tenger') AND name_mn LIKE '%нисдэг тэрэгний буултын талбай';

UPDATE charter_services SET content = replace(content::text,
  'Энэ нь яаралтай дуудлага биш. Амь нас эрсдэлд байвал яаралтай тусламжийн албанд шууд залгана уу. Баталгаажсан яаралтай утсыг энд нэмнэ.',
  'Энэ нь яаралтай дуудлагын үйлчилгээ биш. Амь нас эрсдэлд байвал 103 дугаарт шууд залгана уу.')::jsonb, updated_at = CURRENT_TIMESTAMP
WHERE content::text LIKE '%Баталгаажсан яаралтай утсыг энд нэмнэ.%';

UPDATE charter_services SET content = replace(replace(content::text,
  'Улаанбаатарын дээгүүр нисч,', 'Улаанбаатарын дээгүүр нисэж,'),
  'Цонжин болдог', 'Цонжин Болдог')::jsonb, updated_at = CURRENT_TIMESTAMP
WHERE content::text LIKE '%Цонжин болдог%' OR content::text LIKE '%дээгүүр нисч,%';

UPDATE charter_services SET content = replace(content::text,
  'Mediterranean Fusion концепцтой танд хоол үйлчилгээний сервисийг санал болгож байна.',
  'Mediterranean Fusion концепцтой ресторан бөгөөд таны арга хэмжээнд хоолоор үйлчилнэ.')::jsonb, updated_at = CURRENT_TIMESTAMP
WHERE content::text LIKE '%хоол үйлчилгээний сервисийг санал болгож байна.%';
