-- A post on ground transfers in the company's Sprinter (client, 23 December 2026), with the van in A-JET livery. The same text is
-- built into the site (lib/blog-seed.ts). ON CONFLICT keeps a post that already exists, or was edited, untouched.
INSERT INTO blog_posts (id, title_mn, title_en, body_mn, body_en, image_key, focal_x, focal_y, alt_mn, alt_en, published, published_at, created_by, updated_by)
VALUES
  ($t$guest-transfers$t$, $t$Хувийн тээвэр: нислэгийн өмнө тосож, дараа нь хүргэнэ$t$, $t$Private transfers: to and from your flight$t$,
   $t$A-JET нислэгийн өмнө зочдоо тосож, нислэгийн дараа хүргэж өгдөг.

Mercedes-Benz Sprinter эсвэл BYD жийпээр нисдэг тэрэгний буух талбай, зочид буудал эсвэл тохиролцсон газарт хүргэнэ.

Нислэгийн хүсэлт илгээхдээ «Хувийн тээвэр»-ийг сонгоорой. Тосох цаг, байршлыг хүсэлт бүрээр тантай баталгаажуулна.$t$,
   $t$A-JET picks guests up before their flight and takes them on afterwards.

By Mercedes-Benz Sprinter or BYD SUV to the helipad, your hotel or an agreed location.

Choose “Private transfer” when you send a flight request. Pick-up time and place are confirmed with you for each request.$t$,
   $t$/img/ajet/van-livery.webp$t$, 50, 50, $t$A-JET-ийн тэмдэгтэй хар Mercedes-Benz Sprinter$t$, $t$The black Mercedes-Benz Sprinter in A-JET livery$t$, 1, '2026-12-23T10:00:00Z', 'seed', 'seed')
ON CONFLICT (id) DO NOTHING;
