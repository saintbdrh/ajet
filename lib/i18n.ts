import { journeyCopy } from "@/lib/journey";
import { uiText } from "@/lib/ui-text";
import { registerUiText } from "@/lib/ui-text-registry";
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
    ui: uiText.mn,
    nav: {
      fleet: "Нисэх парк", services: "Үйлчилгээ", safety: "Аюулгүй ажиллагаа",
      about: "Бидний тухай", helipads: "Буух талбай", destinations: "Чиглэлүүд",
      quote: "Үнийн санал авах", estimate: "Аяллаа төлөвлөх", contact: "Холбогдох",
    },
    siteTitle: "Монгол дахь хувийн нисдэг тэрэгний үйлчилгээ",
    desc: "Монгол дахь хувийн нисдэг тэрэгний үйлчилгээ, кейтеринг, Private Transfer, мэргэжлийн зураг авалт. Аяллын зохицуулалтыг A-JET-ийн баг баталгаажуулна.",
    // cta: the hero booking bar's main button.
    hero: { cta: "Үнийн санал авах", phone: "Утсаар холбогдох" },
    home: {
      title: "Агаар дахь аюулгүй сонголт",
      intro: "Монгол орноор нисдэг тэргээр аялаарай. Ажил, амралтын нислэгийг таны чиглэл, хуваарьт тохируулан төлөвлөнө.",
      bar: {
        label: "Аяллаа хурдан төлөвлөх", from: "Хаанаас", to: "Хаашаа", toPlaceholder: "Очих газар", toRequired: "Очих газраа сонгоно уу",
        when: "Хэзээ", whenPlaceholder: "Явах өдөр", persons: "Зорчигчийн тоо", personsPlaceholder: "Хүний тоо", submit: "Чиглэлээ төлөвлөх",
        trip: "Нислэгийн төрөл", oneWay: "Нэг талын", roundTrip: "Хоёр талын",
      },
      aircraftBook: "Нислэгийн хүсэлт илгээх", aircraftPrev: "Өмнөх нисдэг тэрэг", aircraftNext: "Дараагийн нисдэг тэрэг",
      factsLabel: "Ajet тоогоор",
      whyTitle: "Яагаад биднийг сонгох вэ?",
      why: [
        ["25 жилийн туршлага", "Монголд нисдэг тэрэгний үйлчилгээ үзүүлсэн 25 жилийн туршлага."],
        ["Туршлагатай баг", "Нислэг бүр нисгэгч, үйл ажиллагааны албаны шалгалтын дараа баталгаажна."],
        ["Танд тохирсон үйлчилгээ", "Аяллын зорилго, хуваарь, хэрэгцээнд тань тохируулан үйлчилнэ."],
      ],
      editorialTitle: "Аяллынхаа бусад үйлчилгээг ч нэг дор.",
      editorialBody: "Нислэгээс гадна угтах, үдэх тээвэр, хоолны үйлчилгээ, зураг авалт хэрэгтэй юу? Манай баг эдгээрийг аяллын хөтөлбөртэй тань уялдуулан зохицуулна.",
      editorialButton: "Үйлчилгээтэй танилцах",
      journeysTitle: "Дараагийн аяллаа сонгоорой.",
      journeys: [
        ["Нисэх буудлаас хот руу", "Чингис хаан олон улсын нисэх буудал, Улаанбаатар хотын хооронд нисдэг тэргээр зорчих хүсэлт илгээгээрэй."],
        ["Аяллын дурсамжаа үлдээгээрэй", "Аялал, тэмдэглэлт өдөр эсвэл тусгай төсөлдөө гэрэл зураг, видео бичлэг захиалаарай."],
        ["Хагийн Хар нуурын аялал", "Нисдэг тэргээр Хагийн Хар нуурт очих аяллын хөтөлбөр, багц үнэ болон захиалгын нөхцөлтэй танилцаарай."],
      ],
      journeyLink: "Дэлгэрэнгүй",
      waysTitle: "Нислэг болон нэмэлт үйлчилгээ.",
      waysIntro: "Нислэг, хоолны үйлчилгээ, зураг авалт, угтах, үдэх тээврээ нэг багтай тохиролцон захиалаарай.",
      waysLakeBody: "Хагийн Хар нуурт нисдэг тэргээр очих аялал. Хөтөлбөр, багц үнэ болон нөхцөлийг үзээрэй.",
      waysTransfersBody: "Нисэх буудлаас угтах, үдэх болон аяллын дараагийн цэгт хүргэх тээврийн хүсэлтээ илгээгээрэй.",
      waysExpressBody: "Чингис Хаан олон улсын нисэх буудал болон Улаанбаатар хотыг холбох нисдэг тэрэгний үйлчилгээ.",
      statsKm: "Ниссэн км", statsFlights: "Нислэг",
      sitesTitle: "Аяллын чиглэлүүд.",
      sitesIntro: "Очих газраа сонгоорой. Манай баг чиглэл, буух талбайн нөхцөлийг шалгаж, нислэгийн боломжийг мэдэгдэнэ.",
      directions: "Чиглэл",
    },
    process: {
      eyebrow: "Нислэг захиалах", title: "Гурван алхмаар аяллаа төлөвлөөрэй.", link: "Аяллаа төлөвлөх",
      steps: [
        ["Мэдээллээ илгээнэ.", "Чиглэл, явах өдөр, зорчигчдын тоо болон нэмэлт үйлчилгээний хэрэгцээгээ бичээрэй."],
        ["Үнийн саналаа авна.", "Манай баг нислэгийн боломж, буух талбай, нэмэлт үйлчилгээг шалгаад үнийн саналыг бичгээр хүргэнэ."],
        ["Захиалгаа баталгаажуулна.", "Аяллын нөхцөлийг тохиролцож, захиалга баталгаажсаны дараа уулзах газар, цаг болон нислэгийн дэлгэрэнгүй мэдээллээ авна."],
      ],
    },
    servicesPage: {
      rentalTitle: "Автомашин түрээс", rentalBody: "Аялал, нисэх буудлын угталт, үдэлт эсвэл арга хэмжээнд зориулж A-JET-ийн автомашин түрээслэх хүсэлт илгээгээрэй. Тухайн өдрийн боломж, үнэ болон түрээсийн нөхцөлийг манай баг мэдэгдэнэ.", rentalButton: "Түрээсийн хүсэлт илгээх",
      serviceLink: "Дэлгэрэнгүй танилцах", transfersLink: "Угтах, үдэх үйлчилгээг төлөвлөх", ctaButton: "Хүсэлт илгээх",
    },
    serviceDetail: {
      back: "Бүх үйлчилгээ", eyebrow: "Үйлчилгээний захиалга", title: "Үйлчилгээгээ бидэнтэй тохиролцоорой.",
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
      eyebrow: "Аяллын өмнө", title: "Нислэгтээ бэлтгэх нь.", link: "Нислэгийн бэлтгэлтэй танилцах",
      items: [
        ["Ачаагаа урьдчилан ярилцаарай", "Цүнхний тоо, хэмжээ болон тусгай тоног төхөөрөмжөө мэдэгдээрэй. Багтаамжийг зорчигчдын тоо, чиглэлтэй уялдуулан баталгаажуулна."],
        ["Хувийн хэрэгцээгээ хэлээрэй", "Хүүхэдтэй аялах, хөдөлгөөний дэмжлэг, хоолны хүсэлт зэрэг мэдээллийг багтай урьдчилан ярилцаарай. Эмзэг мэдээллийг эхний хүсэлтэд дэлгэрэнгүй бичих шаардлагагүй."],
        ["Хуваарьт уян хатан хандаарай", "Цаг агаар, буух талбай, нисдэг тэрэгний бэлэн байдалд үндэслэн нислэгийг шийдвэрлэнэ. Уулзах цаг, цэгийг баг баталгаажуулна."],
      ],
    },
    aircraftGallery: { eyebrow: "Зургийн цомог", title: "Нисдэг тэрэгтэй танилцаарай.", hint: "Зураг дээр дарж томруулна уу." },
    experiences: {
      eyebrow: "Монгол орноор аялах", title: "Аяллаа өөрийнхөөрөө төлөвлөөрэй.",
      intro: "Хаашаа, ямар зорилгоор аялах гэж байгаагаа хэлээрэй. Тохирох нислэг, нэмэлт үйлчилгээг хамт сонгоё.",
      items: [
        ["Байгальд амрах", "Очих газар, амрах хугацаа, замдаа саатах цэгүүдээ сонгож аяллын хөтөлбөрөө гаргаарай."],
        ["Ажил хэргийн аялал", "Уулзалт, алслагдсан ажлын талбай, цаашдын аялалдаа тохируулан нислэгээ төлөвлөөрэй."],
        ["Дурсамж болох мөчүүд", "Онцгой өдрөө гэрэл зураг, кейтерингтэй хамт төлөвлөөрэй."],
      ],
    },
    lake: { legend: "Маршрутаа сонгоно уу", cta: "Энэ маршрутаар хүсэлт илгээх" },
    planner: { title: "Хаашаа нисэх вэ?", tourLink: "Хагийн Хар нуурын аяллыг үзэх" },
    toursTitle: "Аялал маршрут",
    safetySubhead: "Нислэг бүрт шалгадаг зүйлс",
    loungeLink: "Аяллаа төлөвлөх",
    credentials: {
      label: "Үйл ажиллагааны мэдээлэл",
      items: ["[AOC №]", "[AMO №]", "[НИСЛЭГИЙН ЦАГ]", "[ЗОРИЧИГЧИЙН СУУДАЛ]"],
      note: "Баталгаажсан гэрчилгээ, нислэгийн цаг болон паркийн мэдээллийг захиалагч нийлүүлнэ.",
    },
    fleet: {
      kicker: "Нисэх парк",
      title: "Хоёр нисдэг тэрэг.\nНэг стандарт.",
      intro: "A-JET-ийн нислэг бүрийг хоёр хөдөлгүүртэй, ижил загварын Airbus EC145-аар гүйцэтгэнэ. Аль нь таныг тосон авсан ч бүхээг, баг, халамж нь адилхан.",
      empty: "Паркийн мэдээлэл удахгүй нэмэгдэнэ.",
      seats: "Зорчигч", range: "Нислэгийн зай", speed: "Крейсер хурд",
      payload: "Ачаалал", engine: "Хөдөлгүүр", registration: "Бүртгэл",
      specificationsPending: "Нислэгийн тохиргоо, зорчигч болон ачааны боломжийг манай баг баталгаажуулна.",
      book: "Захиалах", detail: "Дэлгэрэнгүй",
      verified: "Эх сурвалжаар баталгаажсан",
      noPhoto: "Зургийг захиалагч нийлүүлнэ",
    },
    services: {
      kicker: "Бидний нислэг",
      title: "Нислэг болон нэмэлт үйлчилгээ.",
      intro: "Захиалгат нислэг, кейтеринг, мэргэжлийн зураг авалт, явуулын кампер болон Private Transfer үйлчилгээгээ манай багтай тохиролцоорой.",
      items: journeyCopy.mn.services,
      more: "Үйлчилгээний дэлгэрэнгүй",
    },
    safety: {
      kicker: "Аюулгүй ажиллагаа",
      title: "Нислэг бүрийн өмнө.",
      intro: "Тайван нислэг нямбай бэлтгэлээс эхэлдэг. Нислэгийг баталгаажуулахаас өмнө бид цаг агаар, нисдэг тэрэгний бэлэн байдал, буух талбайг нэг бүрчлэн нягтална. Нислэгийнхээ нарийн мэдээллийг манай багаас лавлаарай.",
      points: [
        "Захиалга баталгаажихаас өмнө нисдэг тэрэг, багийн бэлэн байдлыг шалгана",
        "Цаг агаарын нөхцөлд нисэх эсэхийг нислэгийн командлагч эцэслэн шийднэ",
        "Техникийн үйлчилгээг үйлдвэрлэгчийн хөтөлбөрийн дагуу гүйцэтгэнэ",
        "Нислэгийн хэсэг бүрд ачааны жин, тэнцвэрийг тооцоолно",
        "Зорчигчийн жагсаалтыг гаргаж, нислэгийн төлөвлөгөөг албан ёсоор илгээнэ",
        "Нисгэгч, багийн сургалт, мэргэшлийн хүчинтэй байдлыг тогтмол хянана",
      ],
      certs: [
        { label: "Үйл ажиллагааны гэрчилгээ", title: "[AOC №]", body: "Иргэний нисэхийн ерөнхий газраас олгосон агаарын хөлгийн үйл ажиллагааны гэрчилгээний дугаарыг энд оруулна." },
        { label: "Засварын байгууллага", title: "[AMO №]", body: "Батлагдсан засварын байгууллагын дугаар, хүчинтэй хугацааг энд оруулна." },
        { label: "Нислэгийн баг", title: "[НИСГЭГЧ]", body: "Нисгэгчийн тоо, нийт нислэгийн цаг, олгогдсон ангиллыг энд оруулна." },
        { label: "Даатгал", title: "[ДААТГАГЧ]", body: "Агаарын хөлөг, зорчигч, гуравдагч этгээдийн хариуцлагын даатгагч болон даатгалын хэмжээг энд оруулна." },
      ],
      noFly: {
        heading: "Бид хэзээ нисэхгүй вэ",
        intro: "Монголын цаг агаар хурдан өөрчлөгддөг. Маршрут эсвэл буух талбайн нөхцөл аюулгүй биш бол бид хөөрөхгүй. Энэ шийдвэрийг нислэгийн командлагч нисгэгч гаргана.",
        checks: [
          "Маршрут болон буух талбай дахь салхи, шуурга",
          "Харагдах орчин, үүлний доод хил",
          "Өвлийн хүйтэн, мөсжилтийн хязгаарлалт",
          "Говийн шороон шуурга, Алтайн уулын цаг агаар",
          "Буух талбайн гадаргуу, саад, хүн мал",
        ],
        postponeLabel: "Нислэг хойшлогдвол",
        postponeTitle: "Бид тантай эрт холбогдоно.",
        postponeBody: "Таны нислэгийн зохицуулагч цаг агаарын төлөв, өөр цаг эсвэл маршрутын санал бүхий мэдээллийг аль болох эрт хүргэнэ.",
      },
    },
    about: {
      title: "Бидний тухай",
      intro: "A-JET нь Монголд нисдэг тэрэгний үйлчилгээ үзүүлсэн 25 жилийн туршлагатай. Бид ажил хэргийн болон аяллын нислэгийг зорчигчдын хуваарь, хэрэгцээнд нийцүүлэн төлөвлөдөг.",
      body: "Нислэг бүрийн өмнө чиглэл, буух талбай, нисдэг тэрэг болон багийн бэлэн байдлыг шалгана. Аяллын төлөвлөгөө, нэмэлт үйлчилгээ, үнийн саналыг тантай урьдчилан тохиролцож, нислэгийн бэлтгэлийг манай баг хариуцна.",
      facts: [["[ӨНДӨР]","Талбайн өндөр"],["[ЦАГ]+","Нисгэгчийн нийт нислэгийн цаг"]],
      cta: "Багийн талаар лавлах",
    },
    pads: {
      kicker: "Буух талбай",
      title: "Улаанбаатарт бид таныг хаана буулгах вэ.",
      intro: "Очих газартаа хамгийн ойр буух цэгийг сонгоно уу. Буух зөвшөөрөл, боломжийг манай нислэгийн баг баталгаажуулна.",
      note: "Хотоос гадуурх байршилд нисэх хүсэлтийг мөн хүлээн авна. Буух боломж, зөвшөөрөл болон талбайн нэмэлт судалгаа хэрэгтэй эсэхийг манай баг шалгана.",
    },
    dest: {
      kicker: "Чиглэлүүд", title: "Монгол орноор нисдэг тэргээр аялаарай.",
      intro: "Төлөвлөж буй чиглэлээ бидэнд илгээгээрэй. Манай баг нислэгийн зай, буух талбай, түлш цэнэглэх хэрэгцээ болон зөвшөөрлийг хянаж, боломжит маршрутыг санал болгоно.",
      coordinatesUnavailable: "Баталгаажсан координат одоогоор байхгүй.",
      disclaimer: "Цаг агаарын мэдээлэл нь зөвхөн мэдээллийн зорилготой. Нислэг явах эсэхийг нисгэгч болон үйл ажиллагааны алба шийднэ.",
      map: "Чиглэлүүдийн газрын зураг",
      time: "Нислэгийн хугацаа", pending: "Хугацааг баталгаажуулна",
    },
    faq: { kicker: "Асуулт", title: "Аяллаа төлөвлөхөд", items: journeyCopy.mn.faq },
    cta: { kicker: "Нислэгийн хүсэлт", title: "Хаашаа нисэхийг хүсэж байгаагаа бидэнд хэлээрэй.", sub: "Чиглэл, явах өдөр, зорчигчдын тоо болон нэмэлт үйлчилгээний хэрэгцээгээ бичээрэй. Манай баг боломжийг шалгаж, үнийн саналыг бичгээр хүргэнэ.", btn: "Үнийн санал авах" },
    sample: "Жишээ өгөгдөл: захиалагч баталгаажуулна",
    more: "Бүгдийг харах",
    pending: "Баталгаажуулах",
    form: {
      title: "Үйлчилгээний хүсэлт", name: "Нэр", phone: "Утас", email: "И-мэйл (заавал биш)",
      org: "Байгууллага (заавал биш)", from: "Хаанаас", to: "Хаашаа", round: "Хоёр чиглэлийн нислэг",
      date: "Огноо", time: "Цаг (заавал биш)", pax: "Зорчигчийн тоо",
      notes: "Нэмэлт мэдээлэл (ачаа гэх мэт)", submit: "Хүсэлт илгээх",
      sending: "Илгээж байна…", ok: "Хүсэлт хүлээн авлаа. Дугаар:", okTail: "Диспетчер тантай холбогдоно.",
      replyTime: "Бид ажлын 2 цагийн дотор таны өгсөн утас эсвэл и-мэйлээр холбогдоно.",
      err: "Илгээж чадсангүй. Дахин оролдоно уу, эсвэл утсаар холбогдоно уу.",
    },
    foot: {
      tagline: "Улаанбаатараас эхлэх захиалгат нислэг. Ажил хэргийн болон аяллын нислэгээ A-JET-тэй төлөвлөөрэй.",
      explore: "Аяллын мэдээлэл", company: "Компани", contact: "Холбогдох", groupServices: "Үйлчилгээ", groupHelp: "Тусламж",
      work: "Бидэнтэй хамтран ажиллах", blog: "Мэдээлэл",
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
      intro: "Explore Mongolia by helicopter. Private flights for business and leisure, planned around your route and schedule.",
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
      intro: "Every A-JET flight is flown in the same twin-engine Airbus EC145. Whichever one meets you, the cabin, the crew and the care are the same.",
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
        { label: "Insurance", title: "[INSURER]", body: "The insurer and cover for hull, passenger and third-party liability go here." },
      ],
      noFly: {
        heading: "When we don't fly",
        intro: "Mongolia's weather changes quickly. If conditions on the route or at the landing site are not safe, we do not take off. That decision belongs to the pilot in command.",
        checks: [
          "Wind and gusts along the route and at the landing site",
          "Visibility and cloud base",
          "Winter cold and icing limits",
          "Dust storms in the Gobi and mountain weather in the Altai",
          "Landing site surface, obstacles, people and livestock",
        ],
        postponeLabel: "If a flight is postponed",
        postponeTitle: "We tell you early.",
        postponeBody: "Your flight coordinator contacts you as early as possible with the forecast and alternative times or routes.",
      },
    },
    about: {
      title: "About Us",
      intro: "A-JET has 25 years of experience providing helicopter services in Mongolia. We plan business and leisure flights around our passengers’ schedules and travel needs.",
      body: "Before each flight, our team reviews the route, landing arrangements, aircraft and crew readiness. We agree your itinerary, additional services and written quote with you in advance, then take care of the flight preparations.",
      facts: [["[ELEV]","Field elevation"],["[HRS]+","Combined pilot flight hours"]],
      cta: "Ask about the team",
    },
    pads: {
      kicker: "Landing sites",
      title: "Where we can set you down in Ulaanbaatar.",
      intro: "Choose the landing point closest to your destination. Landing permission and availability will be confirmed by our flight team.",
      note: "You can also request flights to locations outside the city. Our team will review landing conditions, permissions and whether an additional site survey is needed.",
    },
    dest: {
      kicker: "Destinations", title: "Explore Mongolia by helicopter.",
      intro: "Send us your proposed route. Our team will review the distance, landing sites, refuelling needs and permissions before suggesting an itinerary.",
      coordinatesUnavailable: "No verified destination coordinates are available yet.",
      disclaimer: "Weather is shown for information only. The pilot and operations team decide whether a flight goes ahead.",
      map: "Map of destinations",
      time: "Flight time", pending: "To be confirmed",
    },
    faq: { kicker: "Questions", title: "Planning your journey", items: journeyCopy.en.faq },
    cta: { kicker: "Ready when you are", title: "Tell us where you'd like to go.", sub: "Share your route, dates and service preferences. Our team will review availability and return a written quotation, including any catering, photography and ground arrangements.", btn: "Request a quote" },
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

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("site", dict);
