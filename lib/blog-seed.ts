import type { BlogPost } from "@/lib/blog-types";
import { partnerPosts } from "@/lib/partners";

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
  focalY = 50,
): BlogPost => ({
  id, titleMn: mn.title, titleEn: en.title, bodyMn: mn.body, bodyEn: en.body,
  imageKey, focalX: 50, focalY, altMn: mn.alt, altEn: en.alt,
  published: true, publishedAt, partnerId: partnerPosts[id] ?? null, updatedBy: "", updatedAt: publishedAt,
});

export const builtInBlogPosts: BlogPost[] = [
  // One post per partner and resort, each with the partner's logo where there is one (lib/partners.ts partnerPosts), 22 December 2026.
  // Facts from the partners' own websites (salusaviation.com, intermed.mn, sosmedica.mn), news reports and EASA's Part-145 list for
  // MIAT Technics (23 December 2026), public listings for Toilogt and Baatarvan, and the
  // client's own wording for March Nine, Apollo, Mongol Tour, Butèle and Caravan. Migration 0046 writes them into blog_posts.
  post("partner-miat", "2026-12-22T12:00:00.000Z", "/img/ajet/miat-787-clouds.webp",
    {
      title: "MIAT Technics: Агаарын хөлгийн засвар үйлчилгээ",
      body: [
        "МИАТ компанийн агаарын хөлгийн засвар үйлчилгээний (MRO) нэгж бөгөөд A-JET-ийн хамтрагч байгууллага.",
        "Европын Нисэхийн Аюулгүй Ажиллагааны Агентлагийн (EASA) Part-145 зөвшөөрөл (EASA.145.0293) болон ISO 9001 чанарын удирдлагын гэрчилгээтэй.",
        "2019 онд Boeing 737 MAX онгоцны засвар үйлчилгээг өөрийн EASA зөвшөөрлөөр хийж эхэлсэн бөгөөд 2020 онд Украйны олон улсын агаарын тээврийн компанийн онгоцонд C-check буюу их засвар хийсэн. Мөн Boeing 787-9 онгоцны анхны их засварыг гүйцэтгэж, Монголд өргөн их биет онгоцны засвар үйлчилгээг анх удаа хийсэн.",
        "Korean Air, Jeju Air, Jin Air, t’way Air зэрэг гадаадын агаарын тээврийн компаниудад үйлчилдэг.",
      ].join("\n\n"),
      alt: "Үүлсийн дээгүүр нисэж буй МИАТ-ын Boeing 787",
    },
    {
      title: "MIAT Technics: aircraft maintenance",
      body: [
        "MIAT Technics is the aircraft maintenance (MRO) arm of MIAT Mongolian Airlines and a partner of A-JET.",
        "It holds EASA Part-145 approval (EASA.145.0293) and ISO 9001 quality management certification.",
        "In 2019 it began maintaining the Boeing 737 MAX under its own EASA approval, and in 2020 it carried out a C-check for Ukraine International Airlines. It has also completed its first heavy maintenance of a Boeing 787-9, the first widebody maintenance in Mongolia.",
        "Its customers include Korean Air, Jeju Air, Jin Air and t'way Air.",
      ].join("\n\n"),
      alt: "A MIAT Boeing 787 above the clouds",
    },
  ),
  post("partner-salus", "2026-12-22T11:55:00.000Z", "/img/ajet/ec145-forest-pad-side.webp",
    {
      title: "Salus Aviation: Нисдэг тэрэгний засвар үйлчилгээ",
      body: [
        "Нисдэг тэрэг, онгоцны засвар үйлчилгээ, худалдаа, түрээсийн үйлчилгээ үзүүлдэг Шинэ Зеландын компани бөгөөд A-JET-ийн хамтрагч байгууллага.",
        "1936 онд Шинэ Зеландад байгуулагдсан бөгөөд өдгөө Окланд, Куинстаун, Хамилтон хотод, мөн АНУ-ын Боулдер Сити, Өмнөд Африкийн Преториа хотод баазтай.",
        "Нисдэг тэрэгний турбин хөдөлгүүр, хөдөлгөөнт эд анги, сэнсний их засвар болон авионикийн ажил хийдэг ба Kawasaki, Bell, MD Helicopters, Honeywell-ийн эрх бүхий үйлчилгээний төв юм.",
        "Шинэ Зеланд, АНУ (FAA), Европын (EASA) Part 145 зөвшөөрлөөс гадна Монгол Улсын Иргэний нисэхийн ерөнхий газрын Part 145 гэрчилгээтэй.",
      ].join("\n\n"),
      alt: "Ойн дундах буух талбай дээрх A-JET-ийн EC145",
    },
    {
      title: "Salus Aviation: helicopter maintenance",
      body: [
        "Salus Aviation is a New Zealand aviation company that maintains, sells and leases helicopters and fixed-wing aircraft, and a partner of A-JET.",
        "Its history goes back to 1936, when Airwork was founded in New Zealand. Today it has bases in Auckland, Queenstown and Hamilton, in Boulder City in the United States and in Pretoria in South Africa.",
        "It overhauls helicopter turbine engines, dynamic components and blades, works on avionics, and is an authorised service centre for Kawasaki, Bell, MD Helicopters and Honeywell.",
        "Besides its New Zealand, FAA and EASA Part 145 approvals, it holds a Part 145 certificate from the Civil Aviation Authority of Mongolia.",
      ].join("\n\n"),
      alt: "The A-JET EC145 on a helipad among the forest",
    },
  ),
  post("partner-intermed", "2026-12-22T11:50:00.000Z", "/img/ajet/partner-intermed-hospital.webp",
    {
      title: "Интермед эмнэлэг",
      body: [
        "Тэс эмнэлгийг 2014 онд MCS Групп, Энержи Ресурс, Шунхлай Групп гэсэн гурван компани хамтран үүсгэн байгуулсан. Олон улсын JCI (Joint Commission International) магадлан итгэмжлэлийг авсан Монголын анхны эмнэлэг. Мэс засал, дотор, хүүхэд, эх барих, эмэгтэйчүүдийн болон эрчимт эмчилгээний тасагтай, 24 цагийн яаралтай тусламж, лаборатори, дүрс оношилгоотой.",
        "Манай EC145 нисдэг тэрэг тус эмнэлгийн дээврийн буух талбайд газардах эрхтэй ба бид Интермед, SOS Медика Монголтой эмнэлэгүүдтэй хамтран эмнэлгийн түргэн тусламжийн нислэг хийдэг.",
      ].join("\n\n"),
      alt: "Интермед эмнэлгийн барилга, Улаанбаатарын үдшийн гэрэлд",
    },
    {
      title: "Intermed Hospital",
      body: [
        "Intermed Hospital is a general hospital founded by three companies, MCS Group, Energy Resources and Shunkhlai Group. It opened in May 2014.",
        "In 2016 it became the first hospital in Mongolia accredited by Joint Commission International (JCI). It has 90 inpatient beds and departments for surgery, internal medicine, paediatrics, obstetrics and gynaecology, and intensive care.",
        "Its emergency, laboratory and imaging services are open 24 hours a day.",
        "Our EC145 lands directly on the Intermed rooftop helipad in Ulaanbaatar. We fly medical flights together with Intermed Hospital and SOS Medica Mongolia.",
      ].join("\n\n"),
      alt: "The Intermed Hospital building in Ulaanbaatar at dusk",
    },
  ),
  post("partner-sos-medica", "2026-12-22T11:40:00.000Z", "/img/ajet/partner-sos-medica-clinic.webp",
    {
      title: "SOS Медика Монгол",
      body: [
        "2004 оноос хойш Улаанбаатарт эмнэлгийн тусламж үйлчилгээ үзүүлж буй олон улсын хувийн эмнэлэг бөгөөд International SOS-той хамтран ажилладаг.",
        "Гэр бүлийн болон хувийн эрүүл мэндийн үзлэг, оношилгоо, яаралтай тусламж, эмнэлгийн нүүлгэн шилжүүлэлт хийдэг. Рентген, хэт авиан болон лабораторийн шинжилгээ хийх хүчин чадалтай. Уул уурхай, эрчим хүчний компаниуд, элчин сайдын яамд, олон улсын сургууль, байгууллагууд болон хувь хүн, гэр бүлд үйлчилдэг. Бид эмнэлэгийн түргэн тусламжийн салбарт Интермед, SOS Медика Монголтой эмнэлэгүүдтэй хамтран ажиллаж байна.",
      ].join("\n\n"),
      alt: "SOS Медика Монгол эмнэлгийн барилга, хаалганы дэргэд зогсох түргэн тусламжийн машин",
    },
    {
      title: "SOS Medica Mongolia",
      body: [
        "SOS Medica Mongolia is a private clinic that has provided medical care in Ulaanbaatar since 2004, working together with International SOS.",
        "It offers family medicine, health checks, diagnostics, emergency care and medical evacuation, with its own X-ray, ultrasound and laboratory.",
        "It looks after mining and energy companies, embassies, international schools and organisations, as well as individuals and families.",
        "We fly medical flights together with SOS Medica Mongolia and Intermed Hospital.",
      ].join("\n\n"),
      alt: "The SOS Medica Mongolia clinic with an ambulance at the gate",
    }, 0,
  ),
  post("partner-march-nine", "2026-12-22T11:30:00.000Z", "/img/ajet/ec145-reindeer-camp.webp",
    {
      title: "March Nine Media",
      body: [
        "Мэргэжлийн гэрэл зураг, видео зураг авалтын студи. Бидний зураг авалтын хамтрагч бөгөөд кино баг, гэрэл зурагчид, брэндүүдтэй бид агаарын зураг авалтын ажилд хамтрах бүрэн боломжтой. Хотын хамгийн сэтгэл татам зураглал, уудам тал, уул усны үзэсгэлэнг хэрхэн зураглахыг мэддэг бүтээлч багтай хамт нисээрэй.",
      ].join("\n\n"),
      alt: "Цаатны хуаранд буусан A-JET EC145",
    },
    {
      title: "March Nine Media",
      body: [
        "March Nine Media is a professional photo and film studio.",
        "We film from the air together with March Nine Media. The A-JET EC145 gives film crews, photographers and brands a steady platform in the sky.",
        "Fly with a crew that knows where to find the skyline, the open steppe and the mountain light. The price is agreed per project.",
      ].join("\n\n"),
      alt: "The A-JET EC145 at a reindeer herders' camp",
    },
  ),
  post("partner-apollo", "2026-12-22T11:20:00.000Z", "/img/ajet/partner-apollo-interior.webp",
    {
      title: "The Apollo Restaurant & Lounge",
      body: [
        "Газар дундын тэнгисийн зоогийн баялаг уламжлал, орчин үеийн хоолны урлагийг хослуулсан Mediterranean Fusion концепц бүхий дээд зэрэглэлийн ресторан.",
        "Үйлчлүүлэгчийн амьдралын онцгой тэмдэглэлт мөчүүд болох гэрлэх санал тавих, хурим болон ойн баярын нислэгт Apollo-гийн тансаг хоол, кэтирингийн үйлчилгээг захиалах боломжтой.",
      ].join("\n\n"),
      alt: "The Apollo Restaurant & Lounge-ийн танхим",
    },
    {
      title: "The Apollo Restaurant & Lounge",
      body: [
        "Founded in 2024, The Apollo Restaurant brings the rich traditions of Mediterranean cooking together with modern culinary art in a Mediterranean Fusion concept.",
        "For special-occasion flights, such as a proposal, a wedding or an anniversary, you can add Apollo's fine catering.",
        "On resort flights you can choose breakfast or a main meal.",
      ].join("\n\n"),
      alt: "The dining room of The Apollo Restaurant & Lounge",
    },
  ),
  post("partner-mongol-tour", "2026-12-22T11:10:00.000Z", "/img/ajet/partner-mongol-tour-riders.webp",
    {
      title: "Монгол Тур ХХК",
      body: [
        "Ан агнуурын аяллын нислэгийн бидэнтэй хамт зохион байгуулдаг Монгол Тур ХХК нь 1993 оноос хойш Монгол орны олзворын ан агнуурын салбарт үйл ажиллагаа явуулж буй өргөн туршлагатай хамт олон. Бид зорчигчдоо алслагдсан бүс дэх зөвшөөрөгдсөн буух цэгт хүргэж, аяллын дараа урьдчилан тохиролцсон байршлаас угтаж авах үйлчилгээ үзүүлдэг.",
        "Нислэгийн маршрут, буух цэг, хуваарийг цаг агаар, нислэгийн аюулгүй ажиллагааны нөхцөл болон тухайн бүсэд мөрдөх шаардлагад нийцүүлэн төлөвлөнө. Ан агнууртай холбоотой зөвшөөрөл, баримт бичгийг үйлчлүүлэгч өөрөө эсвэл аялал зохион байгуулагч бүрдүүлнэ.",
      ].join("\n\n"),
      alt: "Хээр талд морин аялал хийж буй хүмүүс",
    },
    {
      title: "Mongol Tour",
      body: [
        "Mongol Tour LLC has worked in Mongolia's trophy hunting sector since 1993.",
        "We arrange hunting trip flights together with Mongol Tour, flying guests to an approved landing point in a remote area and collecting them from a place agreed in advance.",
        "Routes, landing points and schedules are planned around the weather, flight safety conditions and the rules of each area. The client or the trip organiser obtains the permits and documents required for hunting.",
      ].join("\n\n"),
      alt: "Riders on a horseback trip across the steppe",
    },
  ),
  post("resort-butele", "2026-12-22T11:00:00.000Z", "/img/ajet/butele-winter-aerial.webp",
    {
      title: "Бүтэлэ ресорт",
      body: [
        "Булган аймгийн үзэсгэлэнт Эгийн голын эрэгт орших Бүтэлэ ресорт бол манай хамтрагч амралтын бааз юм. Жилийн дөрвөн улиралд зочилж, сайхан дурсамж бүтээх аяллыг тань A-Jet улам онцгой болгоно. Тус нислэгээр өглөөний цай эсвэл үдийн хоол захиалж зооглох боломжтой. Нислэгийн хугацаа, үнийг чиглэл бүрээр баталгаажуулна.",
      ].join("\n\n"),
      alt: "Өвлийн Бутэлэ амралтын газар, агаараас",
    },
    {
      title: "Butèle Resort",
      body: [
        "Butèle Resort is A-JET's partner resort. Fly there for a winter getaway.",
        "Skip the long drive. The A-JET helicopter flies you from Ulaanbaatar straight to the resort, so the first hour of your stay is spent there, not on the road.",
        "With your flight you can add breakfast or a main meal from The Apollo Restaurant & Lounge. Travel time and price are confirmed for each destination.",
      ].join("\n\n"),
      alt: "Butèle Resort in winter, from the air",
    },
  ),
  post("resort-toilogt", "2026-12-22T10:50:00.000Z", "/img/ajet/toilogt-camp.webp",
    {
      title: "Тойлогт кемп",
      body: [
        "Хөвсгөл нуурын баруун эрэгт, шинэсэн ойн дунд байрлах тансаг зэрэглэлийн амралтын бааз. Тус бааз руу жуулчид Улаанбаатар- Мөрөн чиглэлийн онгоцоор нисэж, цааш 150 км орчим авто машинаар хүрч очдог. Энэхүү урт аялалд цагаа хэмнэж, кэмп рүү шууд нисэх сонголтыг бид танд санал болгож байна. Тус нислэгээр өглөөний цай эсвэл үдийн хоол захиалж зооглох боломжтой. Нислэгийн хугацаа, үнийг чиглэл бүрээр баталгаажуулна.",
      ].join("\n\n"),
      alt: "Хөвсгөл нуурын эрэг дээрх Тойлогт кемп",
    },
    {
      title: "Toilogt Camp",
      body: [
        "Toilogt Camp is a ger camp on the western shore of Lake Khövsgöl, among the larch forest.",
        "The usual way there from Ulaanbaatar is a flight to Mörön and then around 150 km by car. The A-JET helicopter flies you from Ulaanbaatar straight to the camp.",
        "With your flight you can add breakfast or a main meal from The Apollo Restaurant & Lounge. Travel time and price are confirmed for each destination.",
      ].join("\n\n"),
      alt: "Toilogt Camp on the shore of Lake Khövsgöl",
    },
  ),
  post("resort-baatarvan", "2026-12-22T10:40:00.000Z", "/img/ajet/baatarvan-resort.webp",
    {
      title: "Баатарван амралт",
      body: [
        "Баатарван амралт нь Булган аймгийн Хутаг-Өндөр суманд байрлах амралт, сувиллын цогцолбор газар юм. Байгалийн сайхныг агаараас тольдон, аяллын цагаа хэмнэх шууд нислэгийг бид танд санал болгож байна. Тус нислэгээр өглөөний цай эсвэл үдийн хоол захиалж зооглох боломжтой. Нислэгийн хугацаа, үнийг чиглэл бүрээр баталгаажуулна.",
      ].join("\n\n"),
      alt: "Баатарван амралтын газар",
    },
    {
      title: "Baatarvan Resort",
      body: [
        "Baatarvan Resort is a wellness resort in Khutag-Öndör soum, Bulgan Province.",
        "Skip the long drive. The A-JET helicopter flies you from Ulaanbaatar straight to the resort, so the first hour of your stay is spent there, not on the road.",
        "With your flight you can add breakfast or a main meal from The Apollo Restaurant & Lounge. Travel time and price are confirmed for each destination.",
      ].join("\n\n"),
      alt: "Baatarvan Resort",
    },
  ),
  post("resort-caravan", "2026-12-22T10:30:00.000Z", "/img/ajet/caravan-resort.webp",
    {
      title: "Говь Каравансерай амралтын газар",
      body: [
        "Дундговь аймгийн үзэсгэлэнт Цагаан суваргын байгалийн тогтоц газар орших Говь Каравансерай амралтын газар бидэнтэй хамтран ажилладаг, нисдэг тэргээр шууд хүрэх боломжтой чиглэл юм. Аялах цагаа замд биш амралтанд зарцуулаарай. Тус нислэгээр өглөөний цай эсвэл үдийн хоол захиалж зооглох боломжтой. Нислэгийн хугацаа, үнийг чиглэл бүрээр баталгаажуулна.",
      ].join("\n\n"),
      alt: "Караван амралтын газар",
    },
    {
      title: "Caravan Resort",
      body: [
        "Caravan Resort is one of the resorts the A-JET helicopter flies to directly.",
        "Skip the long drive. The A-JET helicopter flies you from Ulaanbaatar straight to the resort, so the first hour of your stay is spent there, not on the road.",
        "With your flight you can add breakfast or a main meal from The Apollo Restaurant & Lounge. Travel time and price are confirmed for each destination.",
      ].join("\n\n"),
      alt: "Caravan Resort",
    },
  ),
  // Ground transfers in the company's Sprinter (client, 23 December 2026): only what the Guest Pick-up service already states.
  // Migration 0067 writes it into blog_posts.
  post("guest-transfers", "2026-12-23T10:00:00.000Z", "/img/ajet/byd-suv-helipad.webp",
    {
      title: "Хувийн тээвэр: нислэгийн өмнө тосож, дараа нь хүргэнэ",
      body: [
        "A-JET нислэгийн өмнө зочдоо тосож, нислэгийн дараа хүргэж өгдөг.",
        "Mercedes-Benz Sprinter эсвэл BYD жийпээр нисдэг тэрэгний буух талбай, зочид буудал эсвэл тохиролцсон газарт хүргэнэ.",
        "Нислэгийн хүсэлт илгээхдээ «Хувийн тээвэр»-ийг сонгоорой. Тосох цаг, байршлыг хүсэлт бүрээр тантай баталгаажуулна.",
      ].join("\n\n"),
      alt: "A-JET-ийн тэмдэгтэй BYD жийп",
    },
    {
      title: "Private transfers: to and from your flight",
      body: [
        "A-JET picks guests up before their flight and takes them on afterwards.",
        "By Mercedes-Benz Sprinter or BYD SUV to the helipad, your hotel or an agreed location.",
        "Choose “Private transfer” when you send a flight request. Pick-up time and place are confirmed with you for each request.",
      ].join("\n\n"),
      alt: "The BYD SUV in A-JET livery",
    },
    60,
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
