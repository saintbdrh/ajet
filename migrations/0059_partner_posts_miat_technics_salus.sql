-- MIAT's partner post is now about MIAT Technics, MIAT's maintenance company, and Salus Aviation gets a partner post (client,
-- 23 December 2026). The same text is built into the site (lib/blog-seed.ts); the logos come from lib/partners.ts.
UPDATE blog_posts SET title_mn = $t$MIAT Technics: агаарын хөлгийн засвар үйлчилгээ$t$, title_en = $t$MIAT Technics: aircraft maintenance$t$,
    body_mn = $t$MIAT Technics бол МИАТ компанийн агаарын хөлгийн засвар үйлчилгээний (MRO) нэгж бөгөөд A-JET-ийн хамтрагч байгууллага.

Европын Нисэхийн Аюулгүй Ажиллагааны Агентлагийн (EASA) Part-145 зөвшөөрөл (EASA.145.0293) болон ISO 9001 чанарын удирдлагын гэрчилгээтэй.

2019 онд Boeing 737 MAX онгоцны засвар үйлчилгээг өөрийн EASA зөвшөөрлөөр хийж эхэлсэн бөгөөд 2020 онд Украйны олон улсын агаарын тээврийн компанийн онгоцонд C-check буюу их засвар хийсэн. Мөн Boeing 787-9 онгоцны анхны их засварыг гүйцэтгэж, Монголд өргөн их биет онгоцны засвар үйлчилгээг анх удаа хийсэн.

Korean Air, Jeju Air, Jin Air, t'way Air зэрэг гадаадын агаарын тээврийн компаниудад үйлчилдэг.$t$,
    body_en = $t$MIAT Technics is the aircraft maintenance (MRO) arm of MIAT Mongolian Airlines and a partner of A-JET.

It holds EASA Part-145 approval (EASA.145.0293) and ISO 9001 quality management certification.

In 2019 it began maintaining the Boeing 737 MAX under its own EASA approval, and in 2020 it carried out a C-check for Ukraine International Airlines. It has also completed its first heavy maintenance of a Boeing 787-9, the first widebody maintenance in Mongolia.

Its customers include Korean Air, Jeju Air, Jin Air and t'way Air.$t$,
    partner_id = 'miat', updated_at = CURRENT_TIMESTAMP
WHERE id = 'partner-miat';

INSERT INTO blog_posts (id, title_mn, title_en, body_mn, body_en, image_key, focal_x, focal_y, alt_mn, alt_en, published, published_at, created_by, updated_by, partner_id)
VALUES ($t$partner-salus$t$, $t$Salus Aviation: нисдэг тэрэгний засвар үйлчилгээ$t$, $t$Salus Aviation: helicopter maintenance$t$,
   $t$Salus Aviation нь нисдэг тэрэг, онгоцны засвар үйлчилгээ, худалдаа, түрээсийн үйлчилгээ үзүүлдэг Шинэ Зеландын компани бөгөөд A-JET-ийн хамтрагч байгууллага.

Компанийн түүх 1936 онд Шинэ Зеландад байгуулагдсан Airwork компаниас эхэлдэг. Одоо Окланд, Куинстаун, Хамилтон хотод, мөн АНУ-ын Боулдер Сити, Өмнөд Африкийн Претори хотод баазтай.

Нисдэг тэрэгний турбин хөдөлгүүр, хөдөлгөөнт эд анги, сэнсний их засвар болон авионикийн ажил хийдэг бөгөөд Kawasaki, Bell, MD Helicopters, Honeywell-ийн эрх бүхий үйлчилгээний төв юм.

Шинэ Зеланд, АНУ (FAA), Европын (EASA) Part 145 зөвшөөрлөөс гадна Монгол Улсын Иргэний нисэхийн ерөнхий газрын Part 145 гэрчилгээтэй.$t$,
   $t$Salus Aviation is a New Zealand aviation company that maintains, sells and leases helicopters and fixed-wing aircraft, and a partner of A-JET.

Its history goes back to 1936, when Airwork was founded in New Zealand. Today it has bases in Auckland, Queenstown and Hamilton, in Boulder City in the United States and in Pretoria in South Africa.

It overhauls helicopter turbine engines, dynamic components and blades, works on avionics, and is an authorised service centre for Kawasaki, Bell, MD Helicopters and Honeywell.

Besides its New Zealand, FAA and EASA Part 145 approvals, it holds a Part 145 certificate from the Civil Aviation Authority of Mongolia.$t$,
   $t$/img/ajet/ec145-forest-pad-side.webp$t$, 50, 50, $t$Ойн дундах буух талбай дээрх A-JET-ийн EC145$t$, $t$The A-JET EC145 on a helipad among the forest$t$, 1, '2026-12-22T11:55:00Z', 'seed', 'seed', 'salus')
ON CONFLICT (id) DO NOTHING;
