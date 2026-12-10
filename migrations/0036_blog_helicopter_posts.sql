-- The first blog posts: the helicopter information the client asked for (December 2026). The same text is built into the site
-- (lib/blog-seed.ts) and shown until this table exists; from then on these rows are edited, unpublished or deleted on the admin Blog
-- screen like any other post. ON CONFLICT keeps a post that already exists (or was edited) untouched. Dollar quoting ($t$) because the
-- text has apostrophes.
INSERT INTO blog_posts (id, title_mn, title_en, body_mn, body_en, image_key, focal_x, focal_y, alt_mn, alt_en, published, published_at, created_by, updated_by)
VALUES
  ($t$ec145-helicopter$t$, $t$Airbus EC145: A-JET-ийн нисдэг тэрэг$t$, $t$Airbus EC145: the A-JET helicopter$t$,
   $t$A-JET-ийн нислэг бүрийг хоёр хөдөлгүүртэй Airbus EC145 нисдэг тэргээр гүйцэтгэнэ. Бүхээгт найм хүртэлх зорчигч сууна.

Манайд EC145 хоёр бий. Найман хүнээс олон бол хоёр нисдэг тэргээр хамтдаа нисэх боломжтой.

EC145 нисэх буудал, хотын дээврийн буух талбай, нуур, уул, хээр талд буудаг. Улаанбаатараас шууд нисээд, урт замын аялалгүйгээр очих газартаа хүрнэ.

Бид өдрийн цагаар, 07:00–19:00 хооронд нисдэг. Салхи, үүл, харагдац тохиромжгүй бол нислэгийг өөр цагт шилжүүлж, танд урьдчилан мэдэгдэнэ.$t$,
   $t$Every A-JET flight is flown in a twin-engine Airbus EC145, with seats for up to eight passengers.

We have two EC145s, so a group larger than eight can fly together.

The EC145 lands at airports, on city rooftop helipads, and beside lakes, mountains and open steppe. From Ulaanbaatar you fly straight there, without the long drive.

We fly in daylight, between 07:00 and 19:00. If the wind, cloud or visibility isn't right, we move the flight and tell you in advance.$t$,
   $t$/img/ajet/ec145-in-flight.webp$t$, 50, 50, $t$Тэнгэрт нисэж буй A-JET EC145$t$, $t$The A-JET EC145 in flight$t$, 1, '2026-12-04T10:00:00Z', 'seed', 'seed'),
  ($t$ec145-medical-flights$t$, $t$EC145-аар гүйцэтгэх эмнэлгийн нислэг$t$, $t$Medical flights with the EC145$t$,
   $t$A-JET нь SOS Medical болон Интермед эмнэлэгтэй хамтран эмнэлгийн нислэг гүйцэтгэдэг. Манай EC145 Улаанбаатар дахь Интермед эмнэлгийн дээврийн буух талбайд шууд буудаг.

Хэн нэгнийг эмнэлгийн тусламжид шуурхай хүргэх шаардлага гарвал хаанаас, хаашаа, хэзээ гэдгээ бидэнд хэлээрэй. Хүсэлт бүрийг манай баг нягталж, боломжийг тантай шууд баталгаажуулна. Яаралтай болон түргэн тусламжийн нислэгийг 30 минутын өмнө мэдэгдэнэ үү.

Энэ нь яаралтай дуудлага биш. Амь нас эрсдэлд байвал яаралтай тусламжийн албанд шууд залгана уу.$t$,
   $t$A-JET flies medical flights together with SOS Medical and Intermed Hospital. Our EC145 lands directly on the Intermed hospital rooftop helipad in Ulaanbaatar.

When someone needs to reach care quickly, tell us where from, where to and when. Our team reviews every request and confirms what is possible directly with you. Please give 30 minutes' notice for emergency and ambulance flights.

This is an enquiry, not emergency dispatch. If a life is at risk, call the emergency services directly.$t$,
   $t$/img/ajet/emergency-intermed-poster.webp$t$, 50, 50, $t$Интермед эмнэлгийн дээврийн буух талбайд буусан A-JET EC145$t$, $t$The A-JET EC145 on the Intermed hospital rooftop helipad$t$, 1, '2026-12-04T09:00:00Z', 'seed', 'seed')
ON CONFLICT (id) DO NOTHING;
