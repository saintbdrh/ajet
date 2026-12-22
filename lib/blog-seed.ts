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
