import type { BlogPost } from "@/lib/blog-types";

// The first blog posts: the helicopter information the client asked for in the blog (December 2026). Migration 0036 writes the same
// posts into blog_posts, where they are edited, unpublished or deleted on the admin Blog screen like any other post. lib/blog.ts shows
// these built-in copies only while the site has no database or the blog_posts table does not exist yet, so the Blog section is never
// empty before the migration runs. Keep the two in step (tests/blog-seed.test.mjs checks the ids and titles).
//
// RULE: only what the site already states as confirmed. Range, cruise speed and payload stay out until they are verified on the
// admin Aircraft screen (lib/content.ts), as everywhere else on the site.

const post = (
  id: string, publishedAt: string, imageKey: string,
  mn: { title: string; body: string; alt: string },
  en: { title: string; body: string; alt: string },
): BlogPost => ({
  id, titleMn: mn.title, titleEn: en.title, bodyMn: mn.body, bodyEn: en.body,
  imageKey, focalX: 50, focalY: 50, altMn: mn.alt, altEn: en.alt,
  published: true, publishedAt, updatedBy: "", updatedAt: publishedAt,
});

export const builtInBlogPosts: BlogPost[] = [
  // About the partners, from their own websites (miat.com, intermed.mn, sosmedica.mn) and the client's wording for March Nine, Apollo and
  // Mongol Tour (22 December 2026). Migration 0045 writes it into blog_posts.
  post("our-partners", "2026-12-22T10:00:00.000Z", "/img/ajet/ec145-rooftop.webp",
    {
      title: "Бидний хамтрагч байгууллагууд",
      body: [
        "A-JET нислэг бүрийг тухайн салбартаа туршлагатай байгууллагуудтай хамтран зохион байгуулдаг. Эмнэлгийн тээвэр, агаарын зураг авалт, хоолны үйлчилгээ, ан агнуурын аялал бүрт мэргэжлийн хамтрагч бий.",
        "МИАТ бол Монгол Улсын үндэсний агаарын тээвэрлэгч. Монголд иргэний агаарын тээвэр 1956 онд эхэлсэн бөгөөд МИАТ компани 1993 оноос бие даан үйл ажиллагаа явуулж байна. 1996 онд Олон улсын агаарын тээврийн холбоонд (IATA) элссэн.",
        "Интермед эмнэлэг 2014 оны тавдугаар сараас үйл ажиллагаагаа эхэлсэн нэгдсэн эмнэлэг. 2016 онд олон улсын JCI магадлан итгэмжлэлийг авсан Монголын анхны эмнэлэг бөгөөд яаралтай тусламж нь өдөр бүр 24 цагаар ажилладаг. Манай EC145 Интермед эмнэлгийн дээврийн буух талбайд шууд буудаг.",
        "SOS Медика Монгол 2004 оноос хойш Улаанбаатарт эмнэлгийн тусламж үйлчилгээ үзүүлж байна. International SOS-той хамтран ажилладаг бөгөөд гэр бүлийн эмчийн үзлэг, оношилгоо, яаралтай тусламж, эмнэлгийн нүүлгэн шилжүүлэлт хийдэг. Эмнэлгийн нислэгийг бид SOS Медика Монгол, Интермед эмнэлэгтэй хамтран гүйцэтгэдэг.",
        "March Nine Media бол мэргэжлийн зураг авалтын студи. Агаарын зураг авалтыг бид March Nine Media студитэй хамтран хийдэг.",
        "2024 онд үүсгэн байгуулагдсан Apollo ресторан нь Газар дундын тэнгисийн хоолны баялаг уламжлал, орчин үеийн хоолны урлагийг хослуулсан Mediterranean Fusion концепцтой. Онцгой мөчүүдийн нислэг болон амралтын газар руу хийх нислэгийн хоолыг Apollo бэлтгэдэг.",
        "\"Монгол Тур\" ХХК нь 1993 оноос хойш Монгол орны олзворын ан агнуурын салбарт үйл ажиллагаа явуулж байна. Ан агнуурын аяллын нислэгийг бид Монгол Туртай хамтран зохион байгуулдаг.",
      ].join("\n\n"),
      alt: "Улаанбаатар дахь дээврийн буух талбайд буусан A-JET EC145",
    },
    {
      title: "Our partners",
      body: [
        "A-JET runs every flight together with organisations that know their field. Medical transport, aerial filming, catering and hunting trips each have a specialist partner.",
        "MIAT is Mongolia's national flag carrier. Civil air transport in Mongolia began in 1956, and MIAT has operated as its own company since 1993. It joined the International Air Transport Association (IATA) in 1996.",
        "Intermed Hospital is a general hospital that opened in May 2014. In 2016 it became the first hospital in Mongolia accredited by Joint Commission International (JCI), and its emergency department is open 24 hours a day. Our EC145 lands directly on the Intermed rooftop helipad.",
        "SOS Medica Mongolia has provided medical care in Ulaanbaatar since 2004. It works with International SOS and offers family medicine, diagnostics, emergency care and medical evacuation. We fly medical flights together with SOS Medica Mongolia and Intermed Hospital.",
        "March Nine Media is a professional photo and film studio. We film from the air together with March Nine Media.",
        "Founded in 2024, The Apollo Restaurant brings the rich traditions of Mediterranean cooking together with modern culinary art in a Mediterranean Fusion concept. Apollo prepares the food for our special-occasion flights and resort flights.",
        "Mongol Tour LLC has worked in Mongolia's trophy hunting sector since 1993. We arrange hunting trip flights together with Mongol Tour.",
      ].join("\n\n"),
      alt: "The A-JET EC145 on a rooftop helipad in Ulaanbaatar",
    },
  ),
  post("ec145-helicopter", "2026-12-04T10:00:00.000Z", "/img/ajet/ec145-in-flight.webp",
    {
      title: "Airbus EC145: A-JET-ийн нисдэг тэрэг",
      body: [
        "A-JET-ийн нислэг бүрийг хоёр хөдөлгүүртэй Airbus EC145 нисдэг тэргээр гүйцэтгэнэ. Бүхээгт найм хүртэлх зорчигч сууна.",
        "Манайд EC145 хоёр бий. Найман хүнээс олон бол хоёр нисдэг тэргээр хамтдаа нисэх боломжтой.",
        "EC145 нисэх буудал, хотын дээврийн буух талбай, нуур, уул, хээр талд буудаг. Улаанбаатараас шууд нисээд, урт замын аялалгүйгээр очих газартаа хүрнэ.",
        "Бид өдрийн цагаар, 05:00–19:00 хооронд нисдэг. Салхи, үүл, харагдац тохиромжгүй бол нислэгийг өөр цагт шилжүүлж, танд урьдчилан мэдэгдэнэ.",
      ].join("\n\n"),
      alt: "Тэнгэрт нисэж буй A-JET EC145",
    },
    {
      title: "Airbus EC145: the A-JET helicopter",
      body: [
        "Every A-JET flight is flown in a twin-engine Airbus EC145, with seats for up to eight passengers.",
        "We have two EC145s, so a group larger than eight can fly together.",
        "The EC145 lands at airports, on city rooftop helipads, and beside lakes, mountains and open steppe. From Ulaanbaatar you fly straight there, without the long drive.",
        "We fly in daylight, between 05:00 and 19:00. If the wind, cloud or visibility isn't right, we move the flight and tell you in advance.",
      ].join("\n\n"),
      alt: "The A-JET EC145 in flight",
    },
  ),
  post("ec145-medical-flights", "2026-12-04T09:00:00.000Z", "/img/ajet/emergency-intermed-poster.webp",
    {
      title: "EC145-аар гүйцэтгэх эмнэлгийн нислэг",
      body: [
        "A-JET нь SOS Медика Монгол болон Интермед эмнэлэгтэй хамтран эмнэлгийн нислэг гүйцэтгэдэг. Манай EC145 Улаанбаатар дахь Интермед эмнэлгийн дээврийн буух талбайд шууд буудаг.",
        "Хэн нэгнийг эмнэлгийн тусламжид шуурхай хүргэх шаардлага гарвал хаанаас, хаашаа, хэзээ гэдгээ бидэнд хэлээрэй. Хүсэлт бүрийг манай баг нягталж, боломжийг тантай шууд баталгаажуулна. Яаралтай болон түргэн тусламжийн нислэгийг 30 минутын өмнө мэдэгдэнэ үү.",
        "Энэ нь яаралтай дуудлага биш. Амь нас эрсдэлд байвал яаралтай тусламжийн албанд шууд залгана уу.",
      ].join("\n\n"),
      alt: "Интермед эмнэлгийн дээврийн буух талбайд буусан A-JET EC145",
    },
    {
      title: "Medical flights with the EC145",
      body: [
        "A-JET flies medical flights together with SOS Medica Mongolia and Intermed Hospital. Our EC145 lands directly on the Intermed hospital rooftop helipad in Ulaanbaatar.",
        "When someone needs to reach care quickly, tell us where from, where to and when. Our team reviews every request and confirms what is possible directly with you. Please give 30 minutes' notice for emergency and ambulance flights.",
        "This is an enquiry, not emergency dispatch. If a life is at risk, call the emergency services directly.",
      ].join("\n\n"),
      alt: "The A-JET EC145 on the Intermed hospital rooftop helipad",
    },
  ),
];
