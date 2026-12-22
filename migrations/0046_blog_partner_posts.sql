-- One blog post per partner and resort (22 December 2026), replacing the single "our-partners" post of 0045. The same text is built
-- into the site (lib/blog-seed.ts); the partner logos shown on the posts come from lib/partners.ts (partnerPosts). The combined post
-- is removed only while nobody has edited it on the admin Blog screen. ON CONFLICT keeps a post that already exists untouched.
DELETE FROM blog_posts WHERE id = 'our-partners' AND updated_by = 'seed';

INSERT INTO blog_posts (id, title_mn, title_en, body_mn, body_en, image_key, focal_x, focal_y, alt_mn, alt_en, published, published_at, created_by, updated_by)
VALUES
  ($t$partner-miat$t$, $t$МИАТ: Монголын үндэсний агаарын тээвэрлэгч$t$, $t$MIAT: Mongolia's national airline$t$,
   $t$МИАТ бол Монгол Улсын үндэсний агаарын тээвэрлэгч бөгөөд A-JET-ийн хамтрагч байгууллага.

Монголд иргэний агаарын тээвэр 1956 онд эхэлсэн. Өнөөгийн МИАТ компани 1993 онд бие даасан компани болж, 906 ажилтантайгаар үйл ажиллагаагаа эхэлсэн.

МИАТ 1996 онд Олон улсын агаарын тээврийн холбоонд (IATA) элсэж, 2007 онд IATA-гийн нислэгийн аюулгүй ажиллагааны аудитыг (IOSA) амжилттай давсан. 2013 онд Улсын Их Хурлаас үндэсний агаарын тээвэрлэгчийн статус авсан. 2026 онд МИАТ 70 жилийн ойгоо тэмдэглэж байна.

Нисэх буудлын шуурхай нислэгээр бид онгоцоор ирсэн зорчигчдыг нисэх буудлаас хот руу, эсвэл аяллын газар руу нь шууд хүргэдэг.$t$,
   $t$MIAT Mongolian Airlines is Mongolia's national flag carrier and a partner of A-JET.

Civil air transport in Mongolia began in 1956. The present-day MIAT became an independent company in 1993, starting out with 906 employees.

MIAT joined the International Air Transport Association (IATA) in 1996 and passed the IATA Operational Safety Audit (IOSA) in 2007. In 2013 Parliament gave it official status as the national flag carrier. In 2026 MIAT marks its 70th anniversary.

With our airport express flights we take passengers arriving by plane straight from the airport to the city or on to their destination.$t$,
   $t$/img/ajet/miat-787-clouds.webp$t$, 50, 50, $t$Үүлсийн дээгүүр нисэж буй МИАТ-ын Boeing 787$t$, $t$A MIAT Boeing 787 above the clouds$t$, 1, '2026-12-22T12:00:00Z', 'seed', 'seed'),
  ($t$partner-intermed$t$, $t$Интермед эмнэлэг$t$, $t$Intermed Hospital$t$,
   $t$Интермед эмнэлэг нь MCS Групп, Энержи Ресурс, Шунхлай Групп гэсэн гурван компанийн үүсгэн байгуулсан нэгдсэн эмнэлэг бөгөөд 2014 оны тавдугаар сараас үйл ажиллагаагаа эхэлсэн.

2016 онд олон улсын JCI (Joint Commission International) магадлан итгэмжлэлийг авсан Монголын анхны эмнэлэг. Хэвтэн эмчлүүлэх 90 ортой бөгөөд мэс засал, дотор, хүүхэд, эх барих, эмэгтэйчүүдийн болон эрчимт эмчилгээний тасагтай.

Яаралтай тусламж, лаборатори, дүрс оношилгоо өдөр бүр 24 цагаар ажилладаг.

Манай EC145 Улаанбаатар дахь Интермед эмнэлгийн дээврийн буух талбайд шууд буудаг. Эмнэлгийн нислэгийг бид Интермед эмнэлэг, SOS Медика Монголтой хамтран гүйцэтгэдэг.$t$,
   $t$Intermed Hospital is a general hospital founded by three companies, MCS Group, Energy Resources and Shunkhlai Group. It opened in May 2014.

In 2016 it became the first hospital in Mongolia accredited by Joint Commission International (JCI). It has 90 inpatient beds and departments for surgery, internal medicine, paediatrics, obstetrics and gynaecology, and intensive care.

Its emergency, laboratory and imaging services are open 24 hours a day.

Our EC145 lands directly on the Intermed rooftop helipad in Ulaanbaatar. We fly medical flights together with Intermed Hospital and SOS Medica Mongolia.$t$,
   $t$/img/ajet/emergency-intermed-poster.webp$t$, 50, 50, $t$Интермед эмнэлгийн дээврийн буух талбайд буусан A-JET EC145$t$, $t$The A-JET EC145 on the Intermed hospital rooftop helipad$t$, 1, '2026-12-22T11:50:00Z', 'seed', 'seed'),
  ($t$partner-sos-medica$t$, $t$SOS Медика Монгол$t$, $t$SOS Medica Mongolia$t$,
   $t$SOS Медика Монгол нь 2004 оноос хойш Улаанбаатарт эмнэлгийн тусламж үйлчилгээ үзүүлж буй хувийн эмнэлэг бөгөөд International SOS-той хамтран ажилладаг.

Гэр бүлийн эмчийн үзлэг, эрүүл мэндийн үзлэг, оношилгоо, яаралтай тусламж, эмнэлгийн нүүлгэн шилжүүлэлт хийдэг. Рентген, хэт авиан болон лабораторийн шинжилгээг өөрсдөө хийдэг.

Уул уурхай, эрчим хүчний компаниуд, элчин сайдын яамд, олон улсын сургууль, байгууллагууд болон хувь хүн, гэр бүлд үйлчилдэг.

Эмнэлгийн нислэгийг бид SOS Медика Монгол болон Интермед эмнэлэгтэй хамтран гүйцэтгэдэг.$t$,
   $t$SOS Medica Mongolia is a private clinic that has provided medical care in Ulaanbaatar since 2004, working together with International SOS.

It offers family medicine, health checks, diagnostics, emergency care and medical evacuation, with its own X-ray, ultrasound and laboratory.

It looks after mining and energy companies, embassies, international schools and organisations, as well as individuals and families.

We fly medical flights together with SOS Medica Mongolia and Intermed Hospital.$t$,
   $t$/img/ajet/service-air-ambulance.webp$t$, 50, 50, $t$Өвчтөн тээвэрлэж буй A-JET EC145$t$, $t$The A-JET EC145 on a patient transport flight$t$, 1, '2026-12-22T11:40:00Z', 'seed', 'seed'),
  ($t$partner-march-nine$t$, $t$March Nine Media$t$, $t$March Nine Media$t$,
   $t$March Nine Media бол мэргэжлийн гэрэл зураг, видео зураг авалтын студи.

Агаарын зураг авалтыг бид March Nine Media студитэй хамтран хийдэг. Кино баг, гэрэл зурагчид, брэндүүдэд A-JET-ийн EC145 агаараас тогтвортой зураг авах боломж олгоно.

Хотын дүр төрх, уудам тал, уулын гэрэл гэгээг хаанаас олохыг мэддэг багтай хамт нисээрэй. Үнийг зураг авалтын төслөөр тохиролцоно.$t$,
   $t$March Nine Media is a professional photo and film studio.

We film from the air together with March Nine Media. The A-JET EC145 gives film crews, photographers and brands a steady platform in the sky.

Fly with a crew that knows where to find the skyline, the open steppe and the mountain light. The price is agreed per project.$t$,
   $t$/img/ajet/service-photo-film.webp$t$, 50, 50, $t$Хээр талын дээгүүр нисэж буй A-JET EC145-ийн нээлттэй хаалганаас зураг авалт хийж буй оператор$t$, $t$A camera operator filming from the open door of the A-JET EC145 over the steppe$t$, 1, '2026-12-22T11:30:00Z', 'seed', 'seed'),
  ($t$partner-apollo$t$, $t$The Apollo Restaurant & Lounge$t$, $t$The Apollo Restaurant & Lounge$t$,
   $t$2024 онд үүсгэн байгуулагдсан Apollo ресторан нь Газар дундын тэнгисийн хоолны баялаг уламжлал, орчин үеийн хоолны урлагийг хослуулсан Mediterranean Fusion концепцтой.

Онцгой мөчүүдийн нислэгт буюу гэрлэх санал тавих, хурим, ойн баярт Apollo-гийн тансаг хоолыг захиалах боломжтой.

Амралтын газар руу хийх нислэгт өглөөний цай эсвэл үндсэн хоолны сонголт бий.$t$,
   $t$Founded in 2024, The Apollo Restaurant brings the rich traditions of Mediterranean cooking together with modern culinary art in a Mediterranean Fusion concept.

For special-occasion flights, such as a proposal, a wedding or an anniversary, you can add Apollo's fine catering.

On resort flights you can choose breakfast or a main meal.$t$,
   $t$/img/ajet/service-special-events.webp$t$, 50, 50, $t$Уулын оройд лааны гэрэлтэй ширээний дэргэд зогсох хос, ард нь буусан A-JET EC145$t$, $t$A couple by a candlelit table on a mountaintop, the A-JET EC145 landed behind them$t$, 1, '2026-12-22T11:20:00Z', 'seed', 'seed'),
  ($t$partner-mongol-tour$t$, $t$Монгол Тур$t$, $t$Mongol Tour$t$,
   $t$"Монгол Тур" ХХК нь 1993 оноос хойш Монгол орны олзворын ан агнуурын салбарт үйл ажиллагаа явуулж байна.

Ан агнуурын аяллын нислэгийг бид Монгол Туртай хамтран зохион байгуулдаг. Үйлчлүүлэгчдийг алслагдсан бүсийн зөвшөөрөгдсөн буух цэг хүртэл хүргэж, аяллын дараа урьдчилан тохиролцсон газраас тосож авна.

Нислэгийн маршрут, буух цэг, хуваарийг цаг агаар, нислэгийн аюулгүй ажиллагааны нөхцөл болон тухайн бүсэд мөрдөх шаардлагад нийцүүлэн төлөвлөнө. Ан агнууртай холбоотой зөвшөөрөл, баримт бичгийг үйлчлүүлэгч эсвэл аялал зохион байгуулагч бүрдүүлнэ.$t$,
   $t$Mongol Tour LLC has worked in Mongolia's trophy hunting sector since 1993.

We arrange hunting trip flights together with Mongol Tour, flying guests to an approved landing point in a remote area and collecting them from a place agreed in advance.

Routes, landing points and schedules are planned around the weather, flight safety conditions and the rules of each area. The client or the trip organiser obtains the permits and documents required for hunting.$t$,
   $t$/img/ajet/ec145-river-valley.webp$t$, 50, 50, $t$Голын хөндийн дээгүүр нисэж буй A-JET EC145$t$, $t$The A-JET EC145 over a river valley$t$, 1, '2026-12-22T11:10:00Z', 'seed', 'seed'),
  ($t$resort-butele$t$, $t$Бутэлэ амралт$t$, $t$Butèle Resort$t$,
   $t$Бутэлэ амралт бол A-JET-ийн хамтрагч амралтын газар. Өвлийн онцгой аялалдаа Бутэлэ амралт руу нисээрэй.

Урт замыг алгасаарай. A-JET-ийн нисдэг тэрэг таныг Улаанбаатараас амралтын газарт шууд буулгах тул амралтын эхний цаг тань замд биш, тэнд өнгөрнө.

Нислэгтэй хамт автомашинаар тосох, хүргэх үйлчилгээ, The Apollo Restaurant & Lounge-ийн өглөөний цай эсвэл үндсэн хоолыг захиалж болно. Нислэгийн хугацаа, үнийг чиглэл бүрээр баталгаажуулна.$t$,
   $t$Butèle Resort is A-JET's partner resort. Fly there for a winter getaway.

Skip the long drive. The A-JET helicopter flies you from Ulaanbaatar straight to the resort, so the first hour of your stay is spent there, not on the road.

With your flight you can add a pick-up and drop-off by car, and breakfast or a main meal from The Apollo Restaurant & Lounge. Travel time and price are confirmed for each destination.$t$,
   $t$/img/ajet/butele-winter-ec145.webp$t$, 50, 50, $t$Цасан дунд, Бутэлэ амралтын байшингийн өмнө буусан A-JET EC145$t$, $t$The A-JET EC145 in the snow before the Butèle Resort cabins$t$, 1, '2026-12-22T11:00:00Z', 'seed', 'seed'),
  ($t$resort-toilogt$t$, $t$Тойлогт кемп$t$, $t$Toilogt Camp$t$,
   $t$Тойлогт кемп нь Хөвсгөл нуурын баруун эрэгт, шинэсэн ойн дунд байрлах гэр бааз.

Улаанбаатараас Хөвсгөл рүү ихэвчлэн онгоцоор Мөрөн хүрээд, тэндээс 150 орчим км машинаар явдаг. A-JET-ийн нисдэг тэрэг таныг Улаанбаатараас кемп рүү шууд хүргэнэ.

Нислэгтэй хамт автомашинаар тосох, хүргэх үйлчилгээ, The Apollo Restaurant & Lounge-ийн өглөөний цай эсвэл үндсэн хоолыг захиалж болно. Нислэгийн хугацаа, үнийг чиглэл бүрээр баталгаажуулна.$t$,
   $t$Toilogt Camp is a ger camp on the western shore of Lake Khövsgöl, among the larch forest.

The usual way there from Ulaanbaatar is a flight to Mörön and then around 150 km by car. The A-JET helicopter flies you from Ulaanbaatar straight to the camp.

With your flight you can add a pick-up and drop-off by car, and breakfast or a main meal from The Apollo Restaurant & Lounge. Travel time and price are confirmed for each destination.$t$,
   $t$/img/ajet/toilogt-camp.webp$t$, 50, 50, $t$Хөвсгөл нуурын эрэг дээрх Тойлогт кемп$t$, $t$Toilogt Camp on the shore of Lake Khövsgöl$t$, 1, '2026-12-22T10:50:00Z', 'seed', 'seed'),
  ($t$resort-baatarvan$t$, $t$Баатарваан амралт$t$, $t$Baatarvan Resort$t$,
   $t$Баатарваан амралт нь Булган аймгийн Хутаг-Өндөр суманд байрлах амралт, сувиллын газар.

Урт замыг алгасаарай. A-JET-ийн нисдэг тэрэг таныг Улаанбаатараас амралтын газарт шууд буулгах тул амралтын эхний цаг тань замд биш, тэнд өнгөрнө.

Нислэгтэй хамт автомашинаар тосох, хүргэх үйлчилгээ, The Apollo Restaurant & Lounge-ийн өглөөний цай эсвэл үндсэн хоолыг захиалж болно. Нислэгийн хугацаа, үнийг чиглэл бүрээр баталгаажуулна.$t$,
   $t$Baatarvan Resort is a wellness resort in Khutag-Öndör soum, Bulgan Province.

Skip the long drive. The A-JET helicopter flies you from Ulaanbaatar straight to the resort, so the first hour of your stay is spent there, not on the road.

With your flight you can add a pick-up and drop-off by car, and breakfast or a main meal from The Apollo Restaurant & Lounge. Travel time and price are confirmed for each destination.$t$,
   $t$/img/ajet/baatarvan-resort.webp$t$, 50, 50, $t$Баатарваан амралтын газар$t$, $t$Baatarvan Resort$t$, 1, '2026-12-22T10:40:00Z', 'seed', 'seed'),
  ($t$resort-caravan$t$, $t$Караван амралтын газар$t$, $t$Caravan Resort$t$,
   $t$Караван амралтын газар бол A-JET-ийн нисдэг тэргээр шууд очих боломжтой амралтын газруудын нэг.

Урт замыг алгасаарай. A-JET-ийн нисдэг тэрэг таныг Улаанбаатараас амралтын газарт шууд буулгах тул амралтын эхний цаг тань замд биш, тэнд өнгөрнө.

Нислэгтэй хамт автомашинаар тосох, хүргэх үйлчилгээ, The Apollo Restaurant & Lounge-ийн өглөөний цай эсвэл үндсэн хоолыг захиалж болно. Нислэгийн хугацаа, үнийг чиглэл бүрээр баталгаажуулна.$t$,
   $t$Caravan Resort is one of the resorts the A-JET helicopter flies to directly.

Skip the long drive. The A-JET helicopter flies you from Ulaanbaatar straight to the resort, so the first hour of your stay is spent there, not on the road.

With your flight you can add a pick-up and drop-off by car, and breakfast or a main meal from The Apollo Restaurant & Lounge. Travel time and price are confirmed for each destination.$t$,
   $t$/img/ajet/caravan-resort.webp$t$, 50, 50, $t$Караван амралтын газар$t$, $t$Caravan Resort$t$, 1, '2026-12-22T10:30:00Z', 'seed', 'seed')
ON CONFLICT (id) DO NOTHING;
