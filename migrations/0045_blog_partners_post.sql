-- A blog post about A-JET's partners (22 December 2026), from their own websites (miat.com, intermed.mn, sosmedica.mn) and the client's
-- wording for March Nine, Apollo and Mongol Tour. The same text is built into the site (lib/blog-seed.ts). ON CONFLICT keeps a post
-- that already exists (or was edited) untouched.
INSERT INTO blog_posts (id, title_mn, title_en, body_mn, body_en, image_key, focal_x, focal_y, alt_mn, alt_en, published, published_at, created_by, updated_by)
VALUES
  ($t$our-partners$t$, $t$Бидний хамтрагч байгууллагууд$t$, $t$Our partners$t$,
   $t$A-JET нислэг бүрийг тухайн салбартаа туршлагатай байгууллагуудтай хамтран зохион байгуулдаг. Эмнэлгийн тээвэр, агаарын зураг авалт, хоолны үйлчилгээ, ан агнуурын аялал бүрт мэргэжлийн хамтрагч бий.

МИАТ бол Монгол Улсын үндэсний агаарын тээвэрлэгч. Монголд иргэний агаарын тээвэр 1956 онд эхэлсэн бөгөөд МИАТ компани 1993 оноос бие даан үйл ажиллагаа явуулж байна. 1996 онд Олон улсын агаарын тээврийн холбоонд (IATA) элссэн.

Интермед эмнэлэг 2014 оны тавдугаар сараас үйл ажиллагаагаа эхэлсэн нэгдсэн эмнэлэг. 2016 онд олон улсын JCI магадлан итгэмжлэлийг авсан Монголын анхны эмнэлэг бөгөөд яаралтай тусламж нь өдөр бүр 24 цагаар ажилладаг. Манай EC145 Интермед эмнэлгийн дээврийн буух талбайд шууд буудаг.

SOS Медика Монгол 2004 оноос хойш Улаанбаатарт эмнэлгийн тусламж үйлчилгээ үзүүлж байна. International SOS-той хамтран ажилладаг бөгөөд гэр бүлийн эмчийн үзлэг, оношилгоо, яаралтай тусламж, эмнэлгийн нүүлгэн шилжүүлэлт хийдэг. Эмнэлгийн нислэгийг бид SOS Медика Монгол, Интермед эмнэлэгтэй хамтран гүйцэтгэдэг.

March Nine Media бол мэргэжлийн зураг авалтын студи. Агаарын зураг авалтыг бид March Nine Media студитэй хамтран хийдэг.

2024 онд үүсгэн байгуулагдсан Apollo ресторан нь Газар дундын тэнгисийн хоолны баялаг уламжлал, орчин үеийн хоолны урлагийг хослуулсан Mediterranean Fusion концепцтой. Онцгой мөчүүдийн нислэг болон амралтын газар руу хийх нислэгийн хоолыг Apollo бэлтгэдэг.

"Монгол Тур" ХХК нь 1993 оноос хойш Монгол орны олзворын ан агнуурын салбарт үйл ажиллагаа явуулж байна. Ан агнуурын аяллын нислэгийг бид Монгол Туртай хамтран зохион байгуулдаг.$t$,
   $t$A-JET runs every flight together with organisations that know their field. Medical transport, aerial filming, catering and hunting trips each have a specialist partner.

MIAT is Mongolia's national flag carrier. Civil air transport in Mongolia began in 1956, and MIAT has operated as its own company since 1993. It joined the International Air Transport Association (IATA) in 1996.

Intermed Hospital is a general hospital that opened in May 2014. In 2016 it became the first hospital in Mongolia accredited by Joint Commission International (JCI), and its emergency department is open 24 hours a day. Our EC145 lands directly on the Intermed rooftop helipad.

SOS Medica Mongolia has provided medical care in Ulaanbaatar since 2004. It works with International SOS and offers family medicine, diagnostics, emergency care and medical evacuation. We fly medical flights together with SOS Medica Mongolia and Intermed Hospital.

March Nine Media is a professional photo and film studio. We film from the air together with March Nine Media.

Founded in 2024, The Apollo Restaurant brings the rich traditions of Mediterranean cooking together with modern culinary art in a Mediterranean Fusion concept. Apollo prepares the food for our special-occasion flights and resort flights.

Mongol Tour LLC has worked in Mongolia's trophy hunting sector since 1993. We arrange hunting trip flights together with Mongol Tour.$t$,
   $t$/img/ajet/ec145-rooftop.webp$t$, 50, 50, $t$Улаанбаатар дахь дээврийн буух талбайд буусан A-JET EC145$t$, $t$The A-JET EC145 on a rooftop helipad in Ulaanbaatar$t$, 1, '2026-12-22T10:00:00Z', 'seed', 'seed')
ON CONFLICT (id) DO NOTHING;
