-- Undo 0064: put back the wording saved before the Mongolian wording pass.

UPDATE site_copy SET value = 'Хагийн хар нуурын нислэг', updated_at = CURRENT_TIMESTAMP
WHERE locale = 'mn' AND key = 'homeLakeTitle' AND value = 'Хагийн Хар нуурын нислэг';
UPDATE site_copy SET value = 'Улаанбаатар дахь буултын талбай.', updated_at = CURRENT_TIMESTAMP
WHERE locale = 'mn' AND key = 'padsTitle' AND value = 'Улаанбаатар дахь буух талбай.';
UPDATE site_copy SET value = 'Нислэгийн түгээмэл үйлчилгээнүүд', updated_at = CURRENT_TIMESTAMP
WHERE locale = 'mn' AND key = 'charterSectionTitle' AND value = 'Манай үйлчилгээ';

UPDATE route_places SET name_mn = 'Хагийн хар нуур', updated_at = CURRENT_TIMESTAMP
WHERE id = 'khagiin-khar' AND name_mn = 'Хагийн Хар нуур';
UPDATE route_places SET name_mn = replace(name_mn, 'нисдэг тэрэгний буух талбай', 'нисдэг тэрэгний буултын талбай'), updated_at = CURRENT_TIMESTAMP
WHERE id IN ('khiimori', 'baga-tenger') AND name_mn LIKE '%нисдэг тэрэгний буух талбай';

UPDATE charter_services SET content = replace(content::text,
  'Энэ нь яаралтай дуудлагын үйлчилгээ биш. Амь нас эрсдэлд байвал 103 дугаарт шууд залгана уу.',
  'Энэ нь яаралтай дуудлага биш. Амь нас эрсдэлд байвал яаралтай тусламжийн албанд шууд залгана уу. Баталгаажсан яаралтай утсыг энд нэмнэ.')::jsonb
WHERE content::text LIKE '%103 дугаарт шууд залгана уу.%';

UPDATE charter_services SET content = replace(replace(content::text,
  'Улаанбаатарын дээгүүр нисэж,', 'Улаанбаатарын дээгүүр нисч,'),
  'Цонжин Болдог', 'Цонжин болдог')::jsonb
WHERE content::text LIKE '%Цонжин Болдог%';

UPDATE charter_services SET content = replace(content::text,
  'Mediterranean Fusion концепцтой ресторан бөгөөд таны арга хэмжээнд хоолоор үйлчилнэ.',
  'Mediterranean Fusion концепцтой танд хоол үйлчилгээний сервисийг санал болгож байна.')::jsonb
WHERE content::text LIKE '%таны арга хэмжээнд хоолоор үйлчилнэ.%';
