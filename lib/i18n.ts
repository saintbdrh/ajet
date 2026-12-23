import { journeyCopy } from "@/lib/journey";
import { uiText } from "@/lib/ui-text";
import { registerUiText } from "@/lib/ui-text-registry";
import { withZh } from "@/lib/zh";
// The public site's languages. Chinese (zh) is a reading language only: what the staff write and store is Mongolian and English
// (TextLocale), and Chinese pages show the Chinese of the English (lib/zh.ts).
export const locales = ["mn", "en", "zh"] as const;
export type Locale = (typeof locales)[number];
export type TextLocale = "mn" | "en";
export const textLocales = ["mn", "en"] as const;
/** The stored language a page reads from: Chinese pages read the English. */
export const textLocale = (locale: Locale): TextLocale => (locale === "zh" ? "en" : locale);
export const isLocale = (v: string): v is Locale => (locales as readonly string[]).includes(v);
export const BRAND = process.env.NEXT_PUBLIC_BRAND ?? "A-JET Aviation";

// Built-in public copy. Strings the admin Text screen can override are listed in
// lib/cms-fields.ts, which reads its defaults from here, lib/journey.ts,
// lib/experiences.ts and lib/lake-tour.ts. Pages read editable strings through
// getSiteText(locale) in lib/content.ts, never straight from these dictionaries.
const dict = withZh({
  mn: {
    brandTag: "Нислэг",
    ui: uiText.mn,
    nav: {
      fleet: "Нисэх парк", services: "Үйлчилгээ", safety: "Аюулгүй ажиллагаа",
      about: "Бидний тухай", helipads: "Буух талбай", destinations: "Очих газар",
      quote: "Үнийн санал авах", estimate: "Аяллаа төлөвлөх", contact: "Холбоо барих",
    },
    siteTitle: "Монгол дахь нисдэг тэрэгний захиалгат нислэг",
    desc: "Монгол дахь нисдэг тэрэгний захиалгат нислэг, хоолны үйлчилгээ, хувийн тээвэр, мэргэжлийн зураг авалт. Таны аяллын зохицуулалтыг A-JET-ийн баг баталгаажуулна.",
    // cta: the hero booking bar's main button.
    hero: { cta: "Үнийн санал авах", phone: "Утсаар холбогдох" },
    home: {
      title: "Агаар дахь аюулгүй сонголт",
      intro: "Ажил хэрэг, амралтын хувийн нислэг. Таны чиглэл, таны хуваариар.",
      bar: {
        label: "Аяллаа хурдан төлөвлөх", from: "Хаанаас", to: "Хаашаа", toPlaceholder: "Очих газар", toRequired: "Очих газраа сонгоно уу",
        when: "Хэзээ", whenPlaceholder: "Нисэх өдөр", persons: "Зорчигчдын тоо", personsPlaceholder: "Хүний тоо", submit: "Чиглэлээ төлөвлөх",
        trip: "Нислэгийн төрөл", oneWay: "Нэг талын", roundTrip: "Хоёр талын",
      },
      aircraftBook: "Нислэгийн хүсэлт илгээх", aircraftPrev: "Өмнөх нисдэг тэрэг", aircraftNext: "Дараагийн нисдэг тэрэг",
      factsLabel: "Ajet тоогоор",
      whyTitle: "Яагаад биднийг сонгох вэ?",
      why: [
        ["25 жилийн туршлага", "Монголд нисдэг тэргээр үйлчилгээ үзүүлсэн 25 жилийн туршлагатай."],
        ["Туршлагатай баг", "Нисгэгч болон үйл ажиллагааны алба шалгасны дараа нислэг бүрийг баталгаажуулна."],
        ["Танд тохирсон үйлчилгээ", "Аяллын тань зорилго, хуваарь, хэрэгцээнд нийцүүлэн үйлчилнэ."],
      ],
      editorialTitle: "Аяллын бусад үйлчилгээ нэг дор.",
      editorialBody: "Манай баг автомашинаар тосох, хүргэх үйлчилгээ, хоолны үйлчилгээ болон зураг авалтыг таны нислэг, аяллын хөтөлбөртэй уялдуулан зохицуулна.",
      editorialButton: "Үйлчилгээтэй танилцах",
      journeysTitle: "Дараагийн аяллаа сонгоно уу.",
      journeys: [
        ["Нисэх буудлаас хот руу", "Чингис хаан олон улсын нисэх буудал, Улаанбаатар хотын хооронд нисдэг тэргээр зорчих хүсэлтээ илгээнэ үү."],
        ["Аяллын зураг авалт", "Аялал, тэмдэглэлт өдөр эсвэл тусгай төсөлдөө зориулан гэрэл зураг, дүрс бичлэг захиалах боломжтой."],
        ["Хагийн Хар нуурын аялал", "Хагийн Хар нуур руу нисдэг тэргээр аялах хөтөлбөр, багцын үнэ, захиалгын нөхцөлтэй танилцана уу."],
      ],
      journeyLink: "Дэлгэрэнгүй",
      waysTitle: "Нислэг, нэмэлт үйлчилгээ.",
      waysIntro: "Нислэг, хоолны үйлчилгээ, зураг авалт болон автомашинаар тосох, хүргэх үйлчилгээг нэг багтай тохиролцон захиалах боломжтой.",
      waysLakeBody: "Хагийн Хар нуур руу нисдэг тэргээр аялах хөтөлбөр, багцын үнэ, нөхцөлтэй танилцана уу.",
      waysTransfersBody: "Нисэх буудлаас тосох, нисэх буудалд болон аяллын дараагийн цэгт хүргэх автомашины үйлчилгээний хүсэлтээ илгээнэ үү.",
      waysExpressBody: "Чингис Хаан олон улсын нисэх буудал, Улаанбаатар хотын хооронд нисдэг тэргээр шууд ниснэ.",
      statsKm: "Ниссэн км", statsFlights: "Нислэг",
      sitesTitle: "Аяллын чиглэлүүд.",
      sitesIntro: "Очих газраа сонгоно уу. Манай баг нислэгийн чиглэл, буух талбайн нөхцөлийг нягталж, нислэг үйлдэх боломжтой эсэхийг мэдэгдэнэ.",
      directions: "Чиглэл",
    },
    process: {
      eyebrow: "Нислэг захиалах", title: "Аяллаа төлөвлөх гурван алхам.", link: "Аяллаа төлөвлөх",
      steps: [
        ["Мэдээллээ илгээх.", "Очих газар, нисэх өдөр, зорчигчдын тоо болон шаардлагатай нэмэлт үйлчилгээгээ бичнэ үү."],
        ["Үнийн санал авах.", "Манай баг нислэгийн чиглэл, буух талбайн нөхцөл, нислэг үйлдэх болон хүссэн үйлчилгээг үзүүлэх боломжийг нягталж, үнийн саналаа бичгээр хүргэнэ."],
        ["Захиалгаа баталгаажуулах.", "Аяллын хөтөлбөр, нөхцөлийг тохиролцож, захиалга баталгаажсаны дараа та уулзах газар, цаг болон нислэгийн дэлгэрэнгүй мэдээллийг хүлээн авна."],
      ],
    },
    servicesPage: {
      rentalTitle: "Автомашины түрээс", rentalBody: "Аялал, нисэх буудлын угталт, үдэлт, арга хэмжээнд зориулан A-JET-ийн автомашин түрээслэх хүсэлтээ илгээнэ үү. Манай баг тухайн өдөр автомашин түрээслэх боломжтой эсэх, үнэ болон түрээсийн нөхцөлийг мэдэгдэнэ.", rentalButton: "Түрээсийн хүсэлт илгээх",
      serviceLink: "Дэлгэрэнгүй танилцах", transfersLink: "Угтах, үдэх үйлчилгээг төлөвлөх", ctaButton: "Хүсэлт илгээх",
    },
    serviceDetail: {
      back: "Бүх үйлчилгээ", eyebrow: "Үйлчилгээний захиалга", title: "Үйлчилгээгээ бидэнтэй тохиролцоно уу.",
      planTitle: "Төлөвлөхөд хэрэгтэй мэдээлэл", transfersMetaTitle: "Автомашинаар тосох, хүргэх",
      photographyNote: "Гэрэл зураг, дүрс бичлэгийн үйлчилгээнд нислэг автоматаар багтахгүй. Агаараас зураг авах бол нислэг болон шаардлагатай зөвшөөрлийг тусад нь тохиролцоно.",
      preparation: {
        charter: ["Нислэгийн чиглэл, огноо, буцах нислэг", "Зорчигчдын тоо, ачаа тээшний хэмжээ", "Цааш зорчих унаа, хоолны үйлчилгээний хүсэлт"],
        catering: ["Үйлчилгээ авах газар, цаг", "Зочдын тоо, үйлчилгээний хэлбэр", "Манай багтай ярилцах цэс, хоолны сонголт"],
        photography: ["Зураг авалтын санаа, зориулалт", "Зураг авах газар, өдөр", "Зураг авалтын баг, тоног төхөөрөмж, хүлээн авах материал"],
        transfers: ["Тосох, хүргэх газар", "Нислэгийн хуваарь, зочдын тоо", "Ачаа тээш, цаашдын аяллын хөтөлбөр"],
      },
    },
    passengerGuide: {
      eyebrow: "Аяллын өмнө", title: "Аяллын бэлтгэл.", link: "Нислэгийн бэлтгэлтэй танилцах",
      items: [
        ["Ачаа тээш", "Цүнхний тоо, хэмжээ, тусгай тоног төхөөрөмжөө урьдчилан мэдэгдэнэ үү. Авч явах хэмжээг зорчигчдын тоо, чиглэлээс хамааран баталгаажуулна."],
        ["Хувийн хүсэлт", "Хүүхэдтэй аялах, зорчиход туслалцаа авах, хоолны хүсэлтээ урьдчилан мэдэгдэнэ үү. Анхны хүсэлтэд эмзэг мэдээлэл шаардлагагүй."],
        ["Цаг агаар", "Цаг агаар, буух талбай, нисдэг тэрэгний бэлэн байдлаас шалтгаалан төлөвлөгөө өөрчлөгдөж болно. Уулзах цаг, газрыг манай баг баталгаажуулна."],
      ],
    },
    aircraftGallery: { eyebrow: "Зургийн цомог", title: "Нарийн зүйл бүрт анхаарсан.", hint: "Зураг дээр дарж томруулна уу." },
    experiences: {
      eyebrow: "Монгол орноор аялах", title: "Таны аялал, таны сонголт.",
      intro: "Хаашаа, ямар зорилгоор аялах гэж буйгаа бидэнд мэдэгдэнэ үү. Тохирох нислэг, нэмэлт үйлчилгээг хамтдаа сонгоё.",
      items: [
        ["Байгальд амрах", "Очих газар, амрах хугацаа, замдаа хаана саатахаа сонгож, аяллын хөтөлбөрөө гаргана уу."],
        ["Ажил хэргийн аялал", "Уулзалт, алслагдсан ажлын талбайд очих цаг, цаашдын аяллын хуваарьт нийцүүлэн нислэгээ төлөвлөнө үү."],
        ["Дурсамжтай мөчүүд", "Тэмдэглэлт өдрийнхөө гэрэл зураг, зоогийн үйлчилгээг бидэнтэй тохиролцоно уу."],
      ],
    },
    lake: { legend: "Маршрутаа сонгоно уу", cta: "Энэ маршрутаар хүсэлт илгээх" },
    planner: { title: "Хаашаа нисэх вэ?", tourLink: "Хагийн Хар нуурын аяллыг үзэх" },
    toursTitle: "Аяллын хөтөлбөр",
    safetySubhead: "Нислэг бүрд юу шалгадаг вэ?",
    loungeLink: "Аяллаа төлөвлөх",
    credentials: {
      label: "Үйл ажиллагааны мэдээлэл",
      items: ["[AOC №]", "[AMO №]", "[НИСЛЭГИЙН ЦАГ]", "[ЗОРЧИГЧИЙН СУУДАЛ]"],
      note: "Баталгаажсан гэрчилгээ, нислэгийн цаг болон нисэх паркийн мэдээллийг захиалагч гаргаж өгнө.",
    },
    fleet: {
      kicker: "Нисэх парк",
      title: "Хоёр нисдэг тэрэг.\nНэг стандарт.",
      intro: "Хоёр хөдөлгүүртэй Airbus EC145. Ижил бүхээг, ижил түвшний үйлчилгээ.",
      empty: "Нисэх паркийн мэдээллийг удахгүй нийтэлнэ.",
      seats: "Зорчигч", range: "Нислэгийн зай", speed: "Крейсерийн хурд",
      payload: "Даац", engine: "Хөдөлгүүр", registration: "Бүртгэл",
      specificationsPending: "Таны нислэгт ашиглах нисдэг тэрэгний тоноглол, зорчигчийн багтаамж, тээшний зөвшөөрөгдөх хэмжээг манай баг баталгаажуулна.",
      book: "Захиалах", detail: "Дэлгэрэнгүй",
      verified: "Эх сурвалжтай тулгаж нягталсан",
      noPhoto: "Зургийг захиалагч нийлүүлнэ",
    },
    services: {
      kicker: "Манай нислэг",
      title: "Нислэг ба нэмэлт үйлчилгээ.",
      intro: "Захиалгат нислэг, хоолны үйлчилгээ, мэргэжлийн зураг авалт, зөөврийн гал тогоо болон хувийн тээврийн үйлчилгээг манай багтай тохиролцоно уу.",
      items: journeyCopy.mn.services,
      more: "Бүх үйлчилгээ",
    },
    safety: {
      kicker: "Аюулгүй ажиллагаа",
      title: "Нислэг бүрийн өмнө.",
      intro: "Цаг агаар, нисдэг тэрэг, буух талбайг нягталсны дараа нислэгийг баталгаажуулна.",
      points: [
        "Захиалгыг баталгаажуулахын өмнө нисдэг тэрэг болон нислэгийн багийн бэлэн байдлыг нягтална",
        "Цаг агаарын нөхцөлийг харгалзан нисэх эсэхийг хөлгийн дарга эцэслэн шийднэ",
        "Техникийн үйлчилгээг үйлдвэрлэгчийн хөтөлбөрийн дагуу гүйцэтгэнэ",
        "Нислэгийн хэсэг бүрд ачааны жин, тэнцвэрийг тооцоолно",
        "Зорчигчдын жагсаалтыг гаргаж, нислэгийн төлөвлөгөөг албан ёсоор илгээнэ",
        "Нисгэгч болон багийн бусад гишүүдийн сургалт, мэргэшлийн хүчинтэй байдлыг тогтмол хянана",
      ],
      certs: [
        { label: "Агаарын тээвэрлэгчийн гэрчилгээ", title: "AT-015", body: "Иргэний нисэхийн ерөнхий газраас 2023 оны 12 дугаар сарын 28-нд олгосон. Хүчинтэй хугацаа: 2026.12.31." },
        { label: "Засварын байгууллага", title: "[AMO №]", body: "Зөвшөөрөлтэй засварын байгууллагын гэрчилгээний дугаар, хүчинтэй хугацааг энд оруулна." },
        { label: "Нислэгийн баг", title: "[НИСГЭГЧ]", body: "Нисгэгчдийн тоо, нийт нислэгийн цаг, агаарын хөлгийн маягийн зэрэглэлийг энд оруулна." },
        { label: "Даатгал", title: "[ДААТГАГЧ]", body: "Агаарын хөлгийн их биеийн даатгал, зорчигч болон гуравдагч этгээдийн өмнө хүлээх хариуцлагын даатгал тус бүрийн даатгагч, даатгалын хэмжээг энд оруулна." },
      ],
    },
    about: {
      title: "Бидний тухай",
      intro: "Монголд нисдэг тэрэгний үйлчилгээ үзүүлсэн 25 жилийн туршлага. Ажил хэрэг, амралтын нислэгийг таны хуваарьт нийцүүлнэ.",
      body: "Чиглэл, буух талбай, нисдэг тэрэг, багийн бэлэн байдлыг нислэг бүрийн өмнө нягтална. Хөтөлбөр, үйлчилгээ, үнийг тантай урьдчилан тохиролцоно.",
      facts: [["[ӨНДӨР]","Талбайн өндөр"],["[ЦАГ]+","Нисгэгчдийн нийт нислэгийн цаг"]],
      cta: "Багийн талаар лавлах",
    },
    pads: {
      kicker: "Буух талбай",
      title: "Улаанбаатарт хаана буух вэ?",
      intro: "Очих газартаа хамгийн ойр буух талбайг сонгоно уу. Буух зөвшөөрөл, боломжийг манай баг баталгаажуулна.",
      note: "Хотоос гадагш нисэх хүсэлтийг мөн хүлээн авна. Буух нөхцөл, зөвшөөрөл, нэмэлт судалгааны шаардлагыг манай баг нягтална.",
    },
    dest: {
      kicker: "Очих газар", title: "Монгол орон, тэнгэрээс.",
      intro: "Очих газраа илгээнэ үү. Зай, буух талбай, түлш цэнэглэлт, зөвшөөрлийг нягталж, боломжит маршрут санал болгоно.",
      coordinatesUnavailable: "Очих газрын координат одоогоор баталгаажаагүй байна.",
      disclaimer: "Цаг агаарын мэдээлэл нь зөвхөн мэдээллийн зорилготой ба явах нислэгийн цаг агаарын мэдээллийг тухай бүрт нь нисэх баг хүлээн авч ажиллана.",
      map: "Очих газруудын газрын зураг",
      time: "Нислэгийн хугацаа", pending: "Хугацааг баталгаажуулна",
    },
    faq: { kicker: "Асуулт", title: "Аяллаа төлөвлөхөд", items: journeyCopy.mn.faq },
    cta: { kicker: "Нислэгийн хүсэлт", title: "Та хаашаа нисэх вэ?", sub: "Чиглэл, огноо, зорчигчдын тоо, нэмэлт үйлчилгээгээ бичнэ үү. Боломжийг нягталж, үнийн саналыг бичгээр хүргэнэ.", btn: "Үнийн санал авах" },
    sample: "Жишээ өгөгдөл: захиалагч баталгаажуулна",
    more: "Бүгдийг үзэх",
    pending: "Баталгаажуулна",
    form: {
      title: "Үйлчилгээний хүсэлт", name: "Нэр", phone: "Утас", email: "И-мэйл (заавал биш)",
      org: "Байгууллага (заавал биш)", from: "Хаанаас", to: "Хаашаа", round: "Хоёр талын нислэг",
      date: "Огноо", time: "Цаг (заавал биш)", pax: "Зорчигчийн тоо",
      notes: "Нэмэлт мэдээлэл (тээш гэх мэт)", submit: "Хүсэлт илгээх",
      sending: "Илгээж байна…", ok: "Хүсэлтийг хүлээн авлаа. Дугаар:", okTail: "Манай диспетчер тантай холбогдоно.",
      replyTime: "Бид ажлын 2 цагийн дотор таны өгсөн утасны дугаар эсвэл и-мэйл хаягаар холбогдоно.",
      err: "Хүсэлтийг илгээж чадсангүй. Дахин оролдох эсвэл утсаар холбогдоно уу.",
    },
    foot: {
      tagline: "Улаанбаатараас нисдэг тэргээр хийх захиалгат нислэг. Ажил хэргийн болон аяллын нислэгээ A-JET-тэй төлөвлөнө үү.",
      explore: "Аяллын мэдээлэл", company: "Компани", contact: "Холбоо барих", groupServices: "Үйлчилгээ", groupHelp: "Тусламж",
      work: "Хамтран ажиллах", blog: "Мэдээлэл",
      legal: "Нууцлал · Үйлчилгээний нөхцөл",
      note: "Нисгэгч болон нислэгийн үйл ажиллагааны алба шалгасны дараа нислэг бүрийг баталгаажуулна.",
      rights: "© 2026 A-JET Aviation. Бүх эрх хуулиар хамгаалагдсан.",
      address: "Улаанбаатар, Монгол",
      backToTop: "Дээш",
      faqLink: "Түгээмэл асуулт", privacyLink: "Мэдээллийн нууцлал",
    },
  },
  en: {
    brandTag: "Charter",
    ui: uiText.en,
    nav: {
      fleet: "Fleet", services: "Services", safety: "Safety",
      about: "About Us", helipads: "Helipads", destinations: "Destinations",
      quote: "Request a quote", estimate: "Plan your journey", contact: "Contact",
    },
    siteTitle: "Private Helicopter Charter in Mongolia",
    desc: "Private helicopter charter in Mongolia, catering, private transfers and professional photography. Personal travel arrangements, confirmed by the A-JET team.",
    hero: { cta: "Request a quote", phone: "Speak to us" },
    home: {
      title: "The safe choice in the air",
      intro: "Private flights for business and leisure. Your route, your schedule.",
      bar: {
        label: "Plan your journey", from: "From", to: "To", toPlaceholder: "Destination", toRequired: "Choose a destination",
        when: "When", whenPlaceholder: "Departure date", persons: "Passengers", personsPlaceholder: "Passenger count", submit: "Plan this route",
        trip: "Trip type", oneWay: "One-way", roundTrip: "Round-trip",
      },
      aircraftBook: "Enquire about a flight", aircraftPrev: "Previous aircraft", aircraftNext: "Next aircraft",
      factsLabel: "Ajet in numbers",
      whyTitle: "Why choose us?",
      why: [
        ["25 years of experience", "Twenty-five years of helicopter travel in Mongolia's skies."],
        ["Experienced crew", "Every flight is confirmed after a pilot and operations check."],
        ["Personal care", "Your time, your privacy and your comfort come first."],
      ],
      editorialTitle: "The rest of your journey, arranged.",
      editorialBody: "Need ground transfers, catering or photography? Our team can coordinate these services with your flight and itinerary.",
      editorialButton: "Explore our services",
      journeysTitle: "Choose your next journey.",
      journeys: [
        ["Airport to city", "Request a helicopter transfer between Chinggis Khaan International Airport and Ulaanbaatar."],
        ["Capture the journey", "Arrange photography or video for your trip, celebration or dedicated shoot."],
        ["Khagiin Khar Lake", "Explore the helicopter tour itinerary, package price and booking terms."],
      ],
      journeyLink: "Discover more",
      waysTitle: "Flights and additional services.",
      waysIntro: "Arrange your flight, catering, photography and ground transfers with one team.",
      waysLakeBody: "A set helicopter itinerary to Khagiin Khar Lake, with a published package price.",
      waysTransfersBody: "Plan airport arrivals and onward ground transfers with our team.",
      waysExpressBody: "A direct helicopter connection between Chinggis Khaan International Airport and Ulaanbaatar.",
      statsKm: "Kilometres flown", statsFlights: "Flights",
      sitesTitle: "Places to explore.",
      sitesIntro: "Choose your destination. Our team will review the route and landing conditions, then confirm whether the flight can be arranged.",
      directions: "Directions",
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
      rentalTitle: "Vehicle rental", rentalBody: "Request an A-JET branded vehicle for ground travel, arrivals or events. Our team confirms availability and terms.", rentalButton: "Request a rental",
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
      eyebrow: "BEFORE YOU FLY", title: "Before you fly.", link: "Our approach to flight preparation",
      items: [
        ["Luggage", "Please tell us the number and size of bags and any special equipment. Allowances are confirmed for your party and route."],
        ["Personal requests", "Let us know in advance about children, mobility assistance and catering. Sensitive details are not needed in your first enquiry."],
        ["Weather", "Weather, the landing site and aircraft readiness may affect the plan. Our team will confirm your meeting time and place."],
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
    planner: { title: "Where will we take you?", tourLink: "Explore the Khagiin Khar Lake tour" },
    toursTitle: "Tour itineraries",
    safetySubhead: "What we check on every flight",
    loungeLink: "Plan your journey",
    credentials: {
      label: "Operating credentials",
      items: ["[AOC No.]", "[AMO No.]", "[FLIGHT HOURS]", "[PASSENGER SEATS]"],
      note: "Verified certificates, flight hours and fleet details are to be supplied by the operator.",
    },
    fleet: {
      kicker: "The fleet",
      title: "Two aircraft.\nOne standard.",
      intro: "Twin-engine Airbus EC145 helicopters. The same cabin, the same standard of care.",
      empty: "Fleet details are coming soon.",
      seats: "Passengers", range: "Range", speed: "Cruise speed",
      payload: "Payload", engine: "Engine", registration: "Registration",
      specificationsPending: "Our team confirms the aircraft configuration, passenger capacity and baggage allowance for your flight.",
      book: "Book now", detail: "Full details",
      verified: "Verified against a source",
      noPhoto: "Photography to be supplied",
    },
    services: {
      kicker: "What we fly",
      title: "The flight is only the beginning.",
      intro: "Arrange helicopter charter, catering, professional photography, a mobile camper and private transfers with our team.",
      items: journeyCopy.en.services,
      more: "All services",
    },
    safety: {
      kicker: "Safety",
      title: "Before every flight.",
      intro: "A flight is confirmed only after the weather, aircraft and landing site have been reviewed.",
      points: [
        "Aircraft and crew readiness checked before a booking is confirmed",
        "The pilot in command makes the final decision on weather",
        "Maintenance to manufacturer programmes",
        "Weight and balance computed for every sector",
        "Passenger manifest and filed flight plan",
        "Crew training and currency reviewed for operations",
      ],
      certs: [
        { label: "Air operator certificate", title: "AT-015", body: "Issued by the Civil Aviation Authority of Mongolia on 28 December 2023. Valid until 31 December 2026." },
        { label: "Approved maintenance organisation", title: "[AMO No.]", body: "The approved maintenance organisation number and its validity go here." },
        { label: "Flight operations team", title: "[CREW]", body: "Number of pilots, combined flight hours and type ratings go here." },
        { label: "Insurance", title: "[INSURER]", body: "The insurer and cover for hull, passenger and third-party liability go here." },
      ],
    },
    about: {
      title: "About Us",
      intro: "25 years of helicopter experience in Mongolia. Business and leisure flights, planned around your schedule.",
      body: "Route, landing site, aircraft and crew are checked before every flight. Itinerary, services and price are agreed with you in advance.",
      facts: [["[ELEV]","Field elevation"],["[HRS]+","Combined pilot flight hours"]],
      cta: "Ask about the team",
    },
    pads: {
      kicker: "Landing sites",
      title: "Where can we land in Ulaanbaatar?",
      intro: "Choose the helipad closest to your destination. Our flight team will confirm permission and availability.",
      note: "We also accept requests for flights beyond the city. Our team reviews landing conditions, permissions and any site survey required.",
    },
    dest: {
      kicker: "Destinations", title: "Mongolia, from the air.",
      intro: "Send us your destination. We will review the distance, landing sites, refuelling and permissions, then propose a route.",
      coordinatesUnavailable: "No verified destination coordinates are available yet.",
      disclaimer: "Weather is shown for information only. The pilot and operations team decide whether a flight goes ahead.",
      map: "Map of destinations",
      time: "Flight time", pending: "To be confirmed",
    },
    faq: { kicker: "Questions", title: "Planning your journey", items: journeyCopy.en.faq },
    cta: { kicker: "Ready when you are", title: "Where would you like to fly?", sub: "Share your route, dates, passenger numbers and any additional services. We will review availability and send a written quote.", btn: "Request a quote" },
    sample: "Sample data: to be confirmed by the client",
    more: "View all",
    pending: "To be confirmed",
    form: {
      title: "Service request", name: "Full name", phone: "Phone", email: "Email (optional)",
      org: "Company (optional)", from: "Departure", to: "Destination", round: "Round trip",
      date: "Date", time: "Time (optional)", pax: "Passengers",
      notes: "Anything else we should know? (optional)", submit: "Send request",
      sending: "Sending request…", ok: "Request received. Reference:", okTail: "Our dispatcher will contact you.",
      replyTime: "We reply within 2 working hours, by the phone or email you gave us.",
      err: "Could not send. Please try again or contact us by phone.",
    },
    foot: {
      tagline: "Your journey, in trusted hands. Private helicopter charter from Ulaanbaatar, Mongolia.",
      explore: "Explore", company: "Company", contact: "Contact", groupServices: "Services", groupHelp: "Help",
      work: "Work With Us", blog: "Blog",
      legal: "Privacy · Terms of service",
      note: "Every flight is confirmed after a pilot and operations check.",
      rights: "© 2026 A-JET Aviation. All rights reserved.",
      address: "Ulaanbaatar, Mongolia",
      backToTop: "Back to top",
      faqLink: "Frequently asked questions", privacyLink: "Your information",
    },
  },
} as const);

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

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("site", dict);
