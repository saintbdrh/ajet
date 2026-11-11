import { journeyCopy } from "@/lib/journey";
export const locales = ["mn", "en"] as const;
export type Locale = (typeof locales)[number];
export const isLocale = (v: string): v is Locale => (locales as readonly string[]).includes(v);
export const BRAND = process.env.NEXT_PUBLIC_BRAND ?? "A-JET Aviation";

// Built-in public copy. Strings the admin Text screen can override are listed in
// lib/cms-fields.ts, which reads its defaults from here, lib/journey.ts,
// lib/experiences.ts and lib/lake-tour.ts. Pages read editable strings through
// getSiteText(locale) in lib/content.ts, never straight from these dictionaries.
const dict = {
  mn: {
    brandTag: "Нислэг",
    nav: {
      fleet: "Нисэх парк", services: "Үйлчилгээ", safety: "Аюулгүй байдал",
      about: "Бидний тухай", helipads: "Буух талбай", destinations: "Чиглэлүүд",
      quote: "Үнийн санал авах", estimate: "Аяллаа төлөвлөх", contact: "Холбогдох",
    },
    desc: "Монгол дахь хувийн нисдэг тэрэгний үйлчилгээ, Sparrow-тай хамтарсан VIP кейтеринг, гэрэл зураг, видео. Аяллын зохицуулалтыг A-JET-ийн баг баталгаажуулна.",
    hero: { cta: "Үнийн санал авах", phone: "Утсаар холбогдох" },
    home: {
      eyebrow: "A-JET AVIATION · МОНГОЛ",
      title: "Монголыг өөр өнцгөөс мэдрээрэй.",
      intro: "Таны хэмнэлээр. Таны хүссэн зүгт. Аялал бүрийг танд зориулж төлөвлөнө.",
      primaryCta: "Аяллаа төлөвлөх", secondaryCta: "Нисэх парктай танилцах",
      tagline: "ХУВИЙН НИСЛЭГ · ОНЦГОЙ ҮЙЛЧИЛГЭЭ",
      servicesEyebrow: "ТАНД ЗОРИУЛСАН ҮЙЛЧИЛГЭЭ", servicesTitle: "Аяллаа бүрэн төлөвлөе.", serviceLink: "Дэлгэрэнгүй",
      routesEyebrow: "АЯЛЛЫН ЧИГЛЭЛ", routesTitle: "Хаашаа аялахыг хүсэж байна вэ?",
      routes: [
        { title: "Хагийн Хар нуур", body: "Маршрут, багц үнэ болон захиалга баталгаажуулах мэдээлэлтэй танилцаарай.", link: "Аяллын маршрут" },
        { title: "Нисэх буудлын экспресс", body: "Нисэх буудал болон хотын буух цэгүүдийн хоорондох үйлчилгээний хүсэлт.", link: "Үйлчилгээтэй танилцах" },
        { title: "Өөрийн аяллыг төлөвлөх", body: "Чиглэл, огноо, зорчигчдын тоог сонгож, аяллын төлөвлөгөөгөө хүсэлт болгон илгээгээрэй.", link: "Төлөвлөгч нээх" },
      ],
      statsEyebrow: "НИЙТ НИСЭЛТ",
      aircraftEyebrow: "АЖЛЫН НИСЭХ ХӨЛӨГ", aircraftLink: "Нисэх парктай танилцах",
      editorialEyebrow: "НИСЛЭГЭЭС ЦААШХИ АЯЛАЛ", editorialTitle: "Таны аялалд зориулж.",
      editorialBody: "Чиглэл, хуваарь болон нэмэлт үйлчилгээний хүсэлтээ хуваалцаарай. Манай баг аяллын төлөвлөгөөг хамт боловсруулна.",
    },
    process: {
      eyebrow: "Төлөвлөгөөнөөс аялал хүртэл", title: "Таны цагийг бодолцсон\nгурван алхам.", link: "Аяллаа төлөвлөх",
      steps: [
        ["Хүсэл мөрөөдлөөс эхэлье.", "Чиглэл, өдөр, хамт явах хүмүүс болон хүссэн үйлчилгээгээ хуваалцаарай."],
        ["Бид нарийн төлөвлөе.", "Манай баг маршрут, буух талбай, нислэгийн боломж, нэмэлт үйлчилгээг хянаж бичгээр санал өгнө."],
        ["Аяллаа хамт баталгаажуулъя.", "Төлөвлөгөө, нөхцөлөө тохиролцсоны дараа уулзах цэг болон аяллын дэлгэрэнгүйг авна."],
      ],
    },
    servicesPage: {
      serviceLink: "Дэлгэрэнгүй танилцах", transfersLink: "Угтах, үдэх үйлчилгээг төлөвлөх", ctaButton: "Хүсэлт илгээх",
    },
    serviceDetail: {
      back: "Бүх үйлчилгээ", eyebrow: "Таны хүсэлд нийцүүлэн", title: "Дэлгэрэнгүйг\nхамт төлөвлөе.",
      planTitle: "Төлөвлөхөд хэрэгтэй мэдээлэл", transfersMetaTitle: "Угтах, үдэх тээвэр",
      photographyNote: "Гэрэл зураг, видео үйлчилгээнд нислэг автоматаар багтахгүй. Агаарын зураг авалт бол нислэг болон шаардлагатай зөвшөөрлийг тусад нь тохиролцоно.",
      preparation: {
        charter: ["Чиглэл, огноо болон буцах нислэг", "Зорчигчдын тоо, ачааны хэмжээ", "Цаашдын тээвэр, кейтерингийн хүсэлт"],
        catering: ["Үйлчилгээний байршил, цаг", "Зочдын тоо, хүссэн үйлчилгээний хэлбэр", "Цэс, хоолны сонголтыг багтай ярилцах"],
        photography: ["Зураг авалтын санаа, зориулалт", "Байршил, хүссэн огноо", "Баг, тоног төхөөрөмж, хүлээлгэн өгөх материал"],
        transfers: ["Угтах болон хүргэх байршил", "Нислэгийн хуваарь, зочдын тоо", "Ачаа болон цаашдын аяллын мэдээлэл"],
      },
    },
    passengerGuide: {
      eyebrow: "Аяллын өмнө", title: "Сайхан аялал\nсайн бэлтгэлээс.", link: "Нислэгийн бэлтгэлтэй танилцах",
      items: [
        ["Ачаагаа урьдчилан ярилцаарай", "Цүнхний тоо, хэмжээ болон тусгай тоног төхөөрөмжөө мэдэгдээрэй. Багтаамжийг зорчигчдын тоо, чиглэлтэй уялдуулан баталгаажуулна."],
        ["Хувийн хэрэгцээгээ хэлээрэй", "Хүүхэдтэй аялах, хөдөлгөөний дэмжлэг, хоолны хүсэлт зэрэг мэдээллийг багтай урьдчилан ярилцаарай. Эмзэг мэдээллийг эхний хүсэлтэд дэлгэрэнгүй бичих шаардлагагүй."],
        ["Хуваарьт уян хатан хандаарай", "Цаг агаар, буух талбай, нисдэг тэрэгний бэлэн байдалд үндэслэн нислэгийг шийдвэрлэнэ. Уулзах цаг, цэгийг баг баталгаажуулна."],
      ],
    },
    aircraftGallery: { eyebrow: "Ойроос танилцах", title: "Нарийн бүрдэл бүр.", hint: "Зураг дээр дарж томруулна уу." },
    experiences: {
      eyebrow: "Монголыг өөрөөр мэдэр", title: "Хаашаа гэдгээс\nилүү их утгатай.",
      intro: "Ямар аялал хүсэж байна вэ? Санаагаа хуваалцаарай. Бид боломжийг нь хамт төлөвлөе.",
      items: [
        ["Өөр хэмнэлээр аялах", "Байгальд өнгөрүүлэх цаг, таны хүссэн зогсоол, хувийн хөтөлбөр."],
        ["Таны цаг үнэ цэнтэй", "Бизнес уулзалт, алслагдсан байршил, цааш үргэлжлэх аяллаа уялдуулаарай."],
        ["Дурсамж болох мөчүүд", "Онцгой өдрөө гэрэл зураг, кейтерингтэй хамт төлөвлөөрэй."],
      ],
    },
    lake: { legend: "Маршрутаа сонгоно уу", cta: "Энэ маршрутаар хүсэлт илгээх" },
    planner: { title: "Хаашаа\nнисэх вэ?", tourLink: "Хагийн Хар нуурын аяллыг үзэх" },
    toursTitle: "Аялал маршрут",
    safetySubhead: "Нислэг бүрийн өмнө",
    loungeLink: "Аяллаа төлөвлөх",
    credentials: {
      label: "Үйл ажиллагааны мэдээлэл",
      items: ["[AOC №]", "[AMO №]", "[НИСЛЭГИЙН ЦАГ]", "[ЗОРИЧИГЧИЙН СУУДАЛ]"],
      note: "Баталгаажсан гэрчилгээ, нислэгийн цаг болон паркийн мэдээллийг захиалагч нийлүүлнэ.",
    },
    fleet: {
      kicker: "Нисэх парк",
      title: "Таны аялалд тохирох нисдэг тэрэг.",
      intro: "Нислэгийн чиглэл, зорчигчийн тоо, ачаандаа тохирох нисдэг тэргийг манай багтай хамт сонгоорой. Нислэгийн боломж болон техникийн мэдээллийг захиалгын үеэр баталгаажуулна.",
      empty: "Паркийн мэдээлэл удахгүй нэмэгдэнэ.",
      seats: "Зорчигч", range: "Нислэгийн зай", speed: "Крейсер хурд",
      payload: "Ачаалал", engine: "Хөдөлгүүр", registration: "Бүртгэл",
      specificationsPending: "Нислэгийн тохиргоо, зорчигч болон ачааны боломжийг манай баг баталгаажуулна.",
      book: "Энэ нисдэг тэргээр нисэх", detail: "Дэлгэрэнгүй",
      verified: "Эх сурвалжаар баталгаажсан",
      noPhoto: "Зургийг захиалагч нийлүүлнэ",
    },
    services: {
      kicker: "Бидний нислэг",
      title: "Нислэг бол аяллын зөвхөн эхлэл.",
      intro: "Нисдэг тэрэгний үйлчилгээ, Sparrow-тай хамтарсан VIP кейтеринг, гэрэл зураг болон видео. Угтах, үдэх тээврийн хүсэлтээ мөн багтайгаа ярилцаарай.",
      items: journeyCopy.mn.services,
      more: "Үйлчилгээний дэлгэрэнгүй",
    },
    safety: {
      kicker: "Аюулгүй байдал ба гүйцэтгэл",
      title: "Нислэг бүр эхлэхийн өмнө.",
      intro: "Тайван аялал нямбай бэлтгэлээс эхэлнэ. Цаг агаар, нисдэг тэрэгний бэлэн байдал, буух талбайг нислэг баталгаажихаас өмнө хянана. Аяллынхаа дэлгэрэнгүйг манай багаас асуугаарай.",
      points: [
        "Нислэгийн боломж, багийн бэлэн байдлыг баталгаажуулах",
        "Цаг агаарын хязгаарлалтыг нисгэгч эцэслэн шийднэ",
        "Засварын хуваарь үйлдвэрлэгчийн хөтөлбөрөөр",
        "Ачаа, тэнцвэрийн тооцоо нислэг бүрд",
        "Зорчигчийн бүртгэл ба нислэгийн төлөвлөгөө",
        "Нисгэгчийн сургалт, мэргэшлийн бэлэн байдлыг хангах",
      ],
      certs: [
        { label: "Үйл ажиллагааны гэрчилгээ", title: "[AOC №]", body: "Иргэний нисэхийн ерөнхий газраас олгосон агаарын хөлгийн үйл ажиллагааны гэрчилгээний дугаарыг энд оруулна." },
        { label: "Засварын байгууллага", title: "[AMO №]", body: "Батлагдсан засварын байгууллагын дугаар, хүчинтэй хугацааг энд оруулна." },
        { label: "Нислэгийн баг", title: "[НИСГЭГЧ]", body: "Нисгэгчийн тоо, нийт нислэгийн цаг, олгогдсон ангиллыг энд оруулна." },
      ],
    },
    about: {
      kicker: "Ajet-ийн тухай",
      title: "Цонхны наадах ая тух — бидний амлалт.",
      intro: "A-JET нь 25 жилийн туршлагатай нисдэг тэрэгний үйлчилгээгээр таны цаг хугацаа, нууцлал, тав тухыг эрхэмлэнэ. Монголын тэнгэрийг мэдэх багт аяллаа даатгаарай.",
      body: "Цонхны цаана уудам тал, уул толгод, шинэ өнцгөөс харагдах ертөнц. Цонхны наана амгалан тайван. Нислэг бүрийн бэлтгэл бидний хариуцлага. Харин та үзэсгэлэнт байгалийг тольдон аялаарай.",
      facts: [["[ӨНДӨР]","Талбайн өндөр"],["[ЦАГ]+","Нисгэгчийн нийт нислэгийн цаг"]],
      cta: "Багийн талаар лавлах",
    },
    pads: {
      kicker: "Буух талбай",
      title: "Улаанбаатарт таныг хаана буулгаж чадах вэ.",
      intro: "Хот болон түүний захад байрлах буух талбайнууд. Таны очих газарт хамгийн ойрыг нь хэлээрэй — бид нислэгийг түүнийг тойруулан байгуулна.",
      items: [
        { name: "[БААЗЫН НЭР]", role: "Ajet · Үндсэн бааз", body: "Нислэгийн талбай, түлшний ажиллагаа, засварын цех бүхий өөрийн бааз. Ихэнх нислэг эндээс эхэлж, энд бууна.", coords: "[КООРДИНАТ]" },
        { name: "[ХОТЫН НЭР]", role: "Ajet · Хотын төв", body: "Сүхбаатарын талбайгаас богино зайд байрлах хоёр дахь буух талбай. Хот руу газардуулах хамгийн богино зам.", coords: "[КООРДИНАТ]" },
        { name: "[НИСЭХ ОНГОЦНЫ БУУДАЛ]", role: "Түнш · Онгоцны шилжилт", body: "Олон улсын нисэх онгоцны буудлын дэргэд. Олон улсын нислэгээр ирсэн зочдыг хот руу газардуулахгүйгээр шууд үргэлжлүүлнэ.", coords: "[КООРДИНАТ]" },
        { name: "[БИЗНЕС ТӨВ]", role: "Түнш · Хотын төв", body: "Бизнес төвийн дэргэдэх дээш өргөгдсөн талбай. Энэ талбайд буух төлбөрийг талбайн оператор тогтоодог — бид үнийн саналтай хамт баталгаажуулна.", coords: "[КООРДИНАТ]" },
        { name: "[ЭМНЭЛЭГ]", role: "Зөвхөн эмнэлгийн нислэг", body: "Яаралтай эмнэлгийн нислэгт зориулсан хүлээн авах талбай. Захиалгат болон аяллын нислэгт ашиглахгүй.", coords: "[КООРДИНАТ]" },
        { name: "[ОСЛЫН ТӨВ]", role: "Зөвхөн эмнэлгийн нислэг", body: "Гэмтэл, ослын үед өвчтөн хүлээн авах үндэсний төв. Захиалгат болон аяллын нислэгт ашиглахгүй.", coords: "[КООРДИНАТ]" },
      ],
      note: "Энэ нь бүрэн газрын зураг биш. Хотоос гадна аюулгүй хүрэх боломжтой газарт бууж чадна — талбай байхгүй бол бид судалгаа хийж бэлтгэнэ.",
    },
    dest: {
      kicker: "Чиглэлүүд", title: "Монгол орны хаа ч.",
      intro: "Бид маршрутын зурагт хязгаарлагдахгүй. Аюулгүй буух талбай байвал хүрнэ — байхгүй бол судалгаа хийж бэлтгэнэ.",
      wx: "Мэдээлсэн цаг агаар", ms: "м/с",
      wxObserved: "Мэдээлсэн цаг", wxUnavailable: "Цаг агаарын мэдээлэл одоогоор боломжгүй.",
      wxStale: "Хуучин мэдээлэл — шийдвэр гаргахад ашиглахгүй.",
      locationDisclaimer: "Жишээ өгөгдөл гэж тэмдэглэсэн байршил нь зөвхөн дүрслэлийн зориулалттай; буух талбай эсвэл навигацийн өгөгдөл биш.",
      coordinatesPending: "Байршлын координатыг эх сурвалжтай нь шалгаж дуусаагүй.",
      coordinatesUnavailable: "Баталгаажсан координат одоогоор байхгүй.",
      disclaimer: "Цаг агаарын мэдээлэл нь зөвхөн мэдээллийн зорилготой. Нислэг явах эсэхийг нисгэгч болон үйл ажиллагааны алба шийднэ.",
      map: "Чиглэлүүдийн газрын зураг",
      time: "Нислэгийн хугацаа", pending: "Хугацааг баталгаажуулна",
    },
    faq: { kicker: "Асуулт", title: "Аяллаа төлөвлөхөд", items: journeyCopy.mn.faq },
    cta: { kicker: "Бэлэн үү", title: "Та хаашаа нисмээр байна?", sub: "Чиглэл, огноо, хүссэн үйлчилгээгээ илгээгээрэй. Манай баг нислэгийн боломж, кейтеринг, зураг авалт, газрын тээврийн зохицуулалтыг хянаж үнийн саналыг бичгээр өгнө.", btn: "Үнийн санал авах" },
    sample: "Жишээ өгөгдөл: захиалагч баталгаажуулна",
    more: "Бүгдийг харах",
    pending: "Баталгаажуулах",
    form: {
      title: "Үйлчилгээний хүсэлт", name: "Нэр", phone: "Утас", email: "И-мэйл (заавал биш)",
      org: "Байгууллага (заавал биш)", from: "Хаанаас", to: "Хаашаа", round: "Хоёр чиглэлийн нислэг",
      date: "Огноо", time: "Цаг (заавал биш)", pax: "Зорчигчийн тоо",
      notes: "Нэмэлт мэдээлэл (ачаа гэх мэт)", submit: "Хүсэлт илгээх",
      sending: "Илгээж байна...", ok: "Хүсэлт хүлээн авлаа. Дугаар:", okTail: "Диспетчер тантай холбогдоно.",
      err: "Илгээж чадсангүй. Дахин оролдоно уу, эсвэл утсаар холбогдоно уу.",
    },
    foot: {
      tagline: "Итгэлтэй гарт тайван, тухтай нис. Улаанбаатараас эхлэх таны нислэг.",
      explore: "Судлах", company: "Компани", contact: "Холбогдох",
      legal: "Нууцлал · Үйлчилгээний нөхцөл",
      note: "Нислэг бүр нисгэгч, үйл ажиллагааны албаны шалгалтын дараа баталгаажна.",
      rights: "© 2026 A-JET Aviation. Бүх эрх хуулиар хамгаалагдсан.",
      address: "Улаанбаатар, Монгол",
      backToTop: "Дээшээ",
      faqLink: "Асуулт, хариулт", privacyLink: "Мэдээллийн нууцлал",
    },
  },
  en: {
    brandTag: "Charter",
    nav: {
      fleet: "Fleet", services: "Services", safety: "Safety",
      about: "About", helipads: "Helipads", destinations: "Destinations",
      quote: "Request a quote", estimate: "Plan your journey", contact: "Contact",
    },
    desc: "Private helicopter charter in Mongolia, VIP catering with Sparrow, photography and video. Personal travel arrangements, confirmed by the A-JET team.",
    hero: { cta: "Request a quote", phone: "Speak to us" },
    home: {
      eyebrow: "A-JET AVIATION · MONGOLIA",
      title: "Mongolia, from a different altitude.",
      intro: "Your pace. Your destination. A private journey, considered around you.",
      primaryCta: "Plan your journey", secondaryCta: "Explore the fleet",
      tagline: "PRIVATE FLIGHTS · PERSONAL SERVICE",
      servicesEyebrow: "ARRANGED AROUND YOU", servicesTitle: "Make the journey yours.", serviceLink: "Explore service",
      routesEyebrow: "CHOOSE YOUR JOURNEY", routesTitle: "Where would you like to go?",
      routes: [
        { title: "Khagiin Khar Lake", body: "Explore the itinerary, published package price and booking notice.", link: "View itinerary" },
        { title: "Airport express", body: "Request a transfer between the airport and city landing locations.", link: "Explore transfers" },
        { title: "Your own itinerary", body: "Choose a route, date and group size, then share your plan with our team.", link: "Open planner" },
      ],
      statsEyebrow: "OUR FLIGHT LOG",
      aircraftEyebrow: "THE AIRCRAFT", aircraftLink: "Explore the fleet",
      editorialEyebrow: "MORE THAN THE FLIGHT", editorialTitle: "Considered around you.",
      editorialBody: "Share your route, schedule and any additional needs. Our team will shape a thoughtful plan around your journey.",
    },
    process: {
      eyebrow: "FROM FIRST THOUGHT TO TAKEOFF", title: "Considered at every step.", link: "Begin your journey",
      steps: [
        ["Start with an idea.", "Share your destination, preferred date, travelling party and the details that matter to you."],
        ["Let us shape the details.", "Our team reviews the route, landing arrangements, availability and requested services before preparing a written proposal."],
        ["Make it your journey.", "Once the plan and terms are agreed, receive your meeting arrangements and final itinerary."],
      ],
    },
    servicesPage: {
      serviceLink: "Explore the service", transfersLink: "Explore ground transfer arrangements", ctaButton: "Plan your journey",
    },
    serviceDetail: {
      back: "All services", eyebrow: "SHAPED AROUND YOU", title: "The details make\nthe difference.",
      planTitle: "What helps us plan", transfersMetaTitle: "Ground transfers",
      photographyNote: "Photography does not automatically include a flight. Aerial work requires separate flight and permission arrangements.",
      preparation: {
        charter: ["Departure, destination and return plans", "Party size and luggage requirements", "Onward transfers and catering preferences"],
        catering: ["Service location and preferred time", "Guest count and style of service", "Menu preferences to discuss with the team"],
        photography: ["Creative brief and intended use", "Locations and preferred dates", "Crew, equipment and desired deliverables"],
        transfers: ["Pickup and drop-off locations", "Flight schedule and guest count", "Luggage and onward itinerary"],
      },
    },
    passengerGuide: {
      eyebrow: "BEFORE YOU FLY", title: "A little preparation.\nA more effortless journey.", link: "Our approach to flight preparation",
      items: [
        ["Tell us about your luggage", "Share the number and size of bags and any specialist equipment. Allowances are confirmed for your party and route."],
        ["Make the journey personal", "Discuss children travelling, mobility assistance and catering preferences with the team in advance. You do not need to include sensitive details in your first enquiry."],
        ["Leave room for the conditions", "Weather, landing arrangements and aircraft readiness affect the final plan. Our team confirms your meeting time and location."],
      ],
    },
    aircraftGallery: { eyebrow: "A CLOSER LOOK", title: "Every detail, considered.", hint: "Select a photograph to explore." },
    experiences: {
      eyebrow: "MONGOLIA, FROM ANOTHER PERSPECTIVE", title: "More than a destination.",
      intro: "What brings you here? Start with an idea. We will explore what is possible together.",
      items: [
        ["A different pace", "Time in nature, meaningful stops and an itinerary shaped around you."],
        ["Time, well spent", "Connect meetings, remote locations and onward travel in one considered plan."],
        ["Moments to keep", "Plan an occasion with photography, catering and thoughtful details."],
      ],
    },
    lake: { legend: "Choose your route", cta: "Enquire about this route" },
    planner: { title: "Where will we\ntake you?", tourLink: "Explore the Khagiin Khar Lake tour" },
    toursTitle: "Tour itineraries",
    safetySubhead: "Before every flight",
    loungeLink: "Plan your journey",
    credentials: {
      label: "Operating credentials",
      items: ["[AOC No.]", "[AMO No.]", "[FLIGHT HOURS]", "[PASSENGER SEATS]"],
      note: "Verified certificates, flight hours and fleet details are to be supplied by the operator.",
    },
    fleet: {
      kicker: "The fleet",
      title: "Your journey. The right aircraft.",
      intro: "Explore the aircraft, then tell us about your route, passengers and luggage. Our team will confirm the right aircraft and availability for your journey.",
      empty: "Fleet details are coming soon.",
      seats: "Passengers", range: "Range", speed: "Cruise speed",
      payload: "Payload", engine: "Engine", registration: "Registration",
      specificationsPending: "Our team confirms the aircraft configuration, passenger capacity and baggage allowance for your flight.",
      book: "Fly this aircraft", detail: "Full details",
      verified: "Verified against a source",
      noPhoto: "Photography to be supplied",
    },
    services: {
      kicker: "What we fly",
      title: "The flight is only the beginning.",
      intro: "Helicopter charter, VIP catering with Sparrow, and photography or video. Add arrival and departure arrangements to your enquiry for a complete journey.",
      items: journeyCopy.en.services,
      more: "All services",
    },
    safety: {
      kicker: "Safety & performance",
      title: "Before every flight.",
      intro: "Peace of mind starts with preparation. Weather, aircraft readiness and the landing site are reviewed before a flight is confirmed. Ask our team about the operational details for your journey.",
      points: [
        "Aircraft and crew availability confirmed before booking",
        "Weather limits decided by the pilot in command",
        "Maintenance to manufacturer programmes",
        "Weight and balance computed for every sector",
        "Passenger manifest and filed flight plan",
        "Crew training and currency reviewed for operations",
      ],
      certs: [
        { label: "Air operator certificate", title: "[AOC No.]", body: "The air operator certificate number issued by the Civil Aviation Authority of Mongolia goes here." },
        { label: "Approved maintenance organisation", title: "[AMO No.]", body: "The approved maintenance organisation number and its validity go here." },
        { label: "Flight operations team", title: "[CREW]", body: "Number of pilots, combined flight hours and type ratings go here." },
      ],
    },
    about: {
      kicker: "About Ajet",
      title: "The world outside. Peace inside.",
      intro: "For 25 years, A-JET has brought experience and care to helicopter travel in Mongolia. We value your time, your privacy and the peace of mind you bring on board.",
      body: "Beyond the window: open steppe, mountain ridges and a new perspective. Inside: time to pause and enjoy the view. The preparation behind each flight is our responsibility; the journey is yours.",
      facts: [["[ELEV]","Field elevation"],["[HRS]+","Combined pilot flight hours"]],
      cta: "Ask about the team",
    },
    pads: {
      kicker: "Landing sites",
      title: "Where we can set you down in Ulaanbaatar.",
      intro: "Landing sites across the city and its approaches. Tell us which is closest to where you need to be and we will build the flight around it.",
      items: [
        { name: "[BASE NAME]", role: "Ajet · Primary base", body: "Our own base with a landing area, fuel handling and an in-house maintenance floor. Most charters begin and end here.", coords: "[COORDINATES]" },
        { name: "[CITY PAD]", role: "Ajet · City centre", body: "Our second landing site, a short distance from Sükhbaatar Square — the shortest ground transfer of any site in the city.", coords: "[COORDINATES]" },
        { name: "[AIRPORT PAD]", role: "Partner · Airport transfers", body: "Immediately beside the international airport, where we meet arrivals and fly them onward without a road transfer into the city.", coords: "[COORDINATES]" },
        { name: "[BUSINESS DISTRICT]", role: "Partner · City centre", body: "An elevated pad beside the central business district. Landing here carries a fee set by the site operator — we confirm it with your quote.", coords: "[COORDINATES]" },
        { name: "[HOSPITAL]", role: "Medevac only", body: "A receiving pad used for emergency medical transfers. Not available for charter or scenic flights.", coords: "[COORDINATES]" },
        { name: "[TRAUMA CENTRE]", role: "Medevac only", body: "The national receiving centre for casualty transfers, and our destination of choice when a patient needs trauma care on arrival.", coords: "[COORDINATES]" },
      ],
      note: "This is not the whole map. Outside the city we can land almost anywhere with a safe approach — if a site does not exist yet, we will survey one.",
    },
    dest: {
      kicker: "Destinations", title: "Everywhere in Mongolia.",
      intro: "We are not limited to a route map. If it has a safe landing site, we can reach it — and if it doesn't, we will survey one.",
      wx: "Reported weather", ms: "m/s",
      wxObserved: "Reported", wxUnavailable: "Weather data is currently unavailable.",
      wxStale: "Older report — do not use for operational decisions.",
      locationDisclaimer: "Locations marked as sample data are illustrative only; they are not verified landing sites or navigation data.",
      coordinatesPending: "Location coordinates have not been checked against a source.",
      coordinatesUnavailable: "No verified destination coordinates are available yet.",
      disclaimer: "Weather is shown for information only. The pilot and operations team decide whether a flight goes ahead.",
      map: "Map of destinations",
      time: "Flight time", pending: "To be confirmed",
    },
    faq: { kicker: "Questions", title: "Planning your journey", items: journeyCopy.en.faq },
    cta: { kicker: "Ready when you are", title: "Where would you like to go?", sub: "Share your route, dates and service preferences. Our team will review availability and return a written quotation, including any catering, photography and ground arrangements.", btn: "Request a quote" },
    sample: "Sample data: to be confirmed by the client",
    more: "View all",
    pending: "To be confirmed",
    form: {
      title: "Service request", name: "Full name", phone: "Phone", email: "Email (optional)",
      org: "Company (optional)", from: "Departure", to: "Destination", round: "Round trip",
      date: "Date", time: "Time (optional)", pax: "Passengers",
      notes: "Anything else we should know? (optional)", submit: "Send request",
      sending: "Sending request...", ok: "Request received. Reference:", okTail: "Our dispatcher will contact you.",
      err: "Could not send. Please try again or contact us by phone.",
    },
    foot: {
      tagline: "Your journey, in trusted hands. Private helicopter charter from Ulaanbaatar, Mongolia.",
      explore: "Explore", company: "Company", contact: "Contact",
      legal: "Privacy · Terms of service",
      note: "Every flight is confirmed after a pilot and operations check.",
      rights: "© 2026 A-JET Aviation. All rights reserved.",
      address: "Ulaanbaatar, Mongolia",
      backToTop: "Back to top",
      faqLink: "Frequently asked questions", privacyLink: "Your information",
    },
  },
} as const;

type Widen<T> = T extends string
  ? string
  : T extends readonly unknown[]
    ? readonly Widen<T[number]>[]
    : T extends object
      ? { [K in keyof T]: Widen<T[K]> }
      : T;

export type Dict = Widen<(typeof dict)["mn"]>;

/** Built-in dictionary for a locale. Editable strings come from getSiteText() instead. */
export const t = (locale: Locale): Dict => dict[locale] as Dict;
