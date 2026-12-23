// Text of the privacy and cookie page (/privacy). Legal text: it is changed in code after review, not on the admin Text screen
// (docs/cms-text-inventory.md). It describes what the site actually does; when a form, an outside service or something kept in
// the browser is added or removed, update the matching section here.
// Still to come from the client: the company's registered legal name (`controller`) and a privacy contact; until then the page
// shows the contact phone and email from the Text screen.
import type { Locale, TextLocale } from "@/lib/i18n";
import { withZh } from "@/lib/zh";
import { registerUiText } from "@/lib/ui-text-registry";

export const PRIVACY_UPDATED = "2026-11-30";

export type PrivacySection = { id: string; heading: string; paragraphs?: string[]; items?: string[] };

type PrivacyText = {
  kicker: string; title: string; lede: string; updated: string; controller: string;
  contents: string; contactHeading: string; contactIntro: string; phone: string; email: string; address: string;
  sections: PrivacySection[];
};

export const privacyText: Record<Locale, PrivacyText> = withZh({
  mn: {
    kicker: "НУУЦЛАЛЫН БОДЛОГО",
    title: "Таны мэдээлэл ба күүки",
    lede: "Энэ вэбсайтаар ямар мэдээлэл цуглуулж, юунд ашигладаг, хэнтэй хуваалцдаг, хэр удаан хадгалдаг, мөн та ямар эрхтэйг энд тайлбарлав.",
    updated: "Сүүлд шинэчилсэн",
    controller: "A-JET",
    contents: "Агуулга",
    contactHeading: "Бидэнтэй холбогдох",
    contactIntro: "Мэдээллээ үзэх, засуулах, устгуулах эсвэл энэ бодлогын талаар лавлах бол доорх хаягаар холбогдоно уу. Хүсэлтийн дугаартай бол дугаараа мөн бичнэ үү.",
    phone: "Утас", email: "И-мэйл", address: "Хаяг",
    sections: [
      {
        id: "who", heading: "Бид хэн бэ",
        paragraphs: [
          "Энэ вэбсайтыг A-JET (цаашид «бид» гэх) ажиллуулдаг. Бид таны вэбсайтаар илгээсэн хувийн мэдээллийг хариуцан хамгаална. Энэхүү бодлогыг Монгол Улсын Хувь хүний мэдээлэл хамгаалах тухай хуульд нийцүүлэн боловсруулсан.",
        ],
      },
      {
        id: "collect", heading: "Бид ямар мэдээлэл цуглуулдаг вэ",
        paragraphs: ["Бид зөвхөн таны маягтад өөрөө оруулсан мэдээллийг цуглуулна:"],
        items: [
          "Нислэг, үйлчилгээний хүсэлт: нэр, утасны дугаар, цахим хаяг (заавал биш), байгууллага, нисэх болон очих газар, газрын зураг дээр сонгосон цэг, огноо, цаг, зорчигчийн тоо, нэмэлт үйлчилгээ, таны бичсэн тэмдэглэл.",
          "Эмнэлгийн тээвэр: өвчтөнийг авах газар, дагалдах хүний тоо, мөн та өөрөө бичсэн бол өвчтөний биеийн байдал, шаардлагатай тоног төхөөрөмжийн талаарх мэдээлэл. Эрүүл мэндийн мэдээлэл нь эмзэг мэдээлэл тул тээвэрлэлтийг зохион байгуулахад зайлшгүй шаардлагатай мэдээллийг л бичнэ үү.",
          "Хамтран ажиллах болон ажилд орох хүсэлт: нэр, цахим хаяг, утасны дугаар, сонирхож буй чиглэл, ажлын туршлагын талаарх мэдээлэл, хавсаргасан CV (PDF). Хамтрагч, хөрөнгө оруулагчийн хүсэлтэд мөн байгууллагын нэр, илгээсэн зурвас багтана.",
          "Техникийн мэдээлэл: маягтыг хэт олон удаа давтан илгээхээс сэргийлэхийн тулд маягт илгээх үед таны IP хаягийг ашиглана. IP хаягийг өөрийг нь хадгалахгүй. Зөвхөн буцаан тайлах боломжгүй хэлбэрт хувиргасан утгыг (hash) нэг хоног хүртэл хадгална.",
        ],
      },
      {
        id: "use", heading: "Мэдээллийг юунд ашигладаг вэ",
        items: [
          "Таны хүсэлтийг нягтлах, нислэг төлөвлөх, үнийн санал бэлтгэж илгээх, тантай холбогдох.",
          "Баталгаажсан нислэг, захиалгыг гүйцэтгэх, нисдэг тэрэгний нислэгийн хуваарь гаргах.",
          "Вэбсайтыг автомат программын хандалт болон хууль бус ашиглалтаас хамгаалах.",
          "Нягтлан бодох бүртгэл болон нисэхийн бүртгэл хөтлөхтэй холбоотой хуулиар хүлээсэн үүргээ биелүүлэх.",
        ],
        paragraphs: ["Бид таны мэдээллийг зар сурталчилгаанд ашиглахгүй, бусдад худалдахгүй. Хүсэлт илгээснээр захиалга автоматаар баталгаажихгүй."],
      },
      {
        id: "share", heading: "Хэнтэй хуваалцдаг вэ",
        paragraphs: ["Таны мэдээллийг зөвхөн A-JET-ийн эрх бүхий ажилтнууд үзнэ. Бид үйлчилгээ үзүүлэхэд шаардлагатай мэдээллийг л дараах байгууллагад дамжуулна:"],
        items: [
          "Cloudflare: вэбсайтыг байршуулах, хамгаалах (автомат программын хандалтыг шалгах), ажилтны нэвтрэлтийг зохицуулах, файл хадгалах.",
          "Өгөгдлийн сангийн үйлчилгээ үзүүлэгч: хүсэлт, захиалгыг хадгалах.",
          "Resend (и-мэйл), Telegram болон үүрэн холбооны оператор (SMS): шинэ хүсэлт ирснийг манай ажилтнуудад мэдэгдэх, танд үнийн санал илгээх.",
          "OpenStreetMap ба Esri: таны хөтөч газрын зургийг эдгээр үйлчилгээнээс шууд татаж харуулдаг тул таны IP хаяг тэдэнд харагдана.",
          "Хамтрагч эмнэлэг: эмнэлгийн тээвэрт SOS Медика Монгол эсвэл Интермед эмнэлгийг сонговол тээвэрлэлтийг хамтран зохион байгуулахын тулд өвчтөний мэдээллийг тухайн эмнэлэгт дамжуулна.",
          "Эрх бүхий байгууллага: хуулийн дагуу шаардсан тохиолдолд.",
        ],
      },
      {
        id: "keep", heading: "Хэр удаан хадгалдаг вэ",
        items: [
          "Хүсэлт, захиалгыг үйлчилгээ дуусах хүртэл, түүнээс хойш хуульд заасан бүртгэл хадгалах хугацаанд хадгална. Та устгуулах хүсэлт гаргавал хуулиар хадгалах үүрэггүй мэдээллийг устгана.",
          "Ажилд орох хүсэлт, CV-г сонгон шалгаруулалт дуусах хүртэл эсвэл та өөрөө устгуулах хүсэлт гаргах хүртэл хадгална.",
          "IP хаягийг хувиргасан утга (hash) нэг хоногийн дотор автоматаар устна.",
          "Аяллын холбоос нь таны сонгосон байршил, огноо, зорчигчийн тоог агуулна. Холбоосыг зөвхөн эдгээр мэдээллийг үзүүлэхийг хүссэн хүмүүстэйгээ хуваалцана уу.",
        ],
      },
      {
        id: "cookies", heading: "Күүки ба хөтөчид хадгалах мэдээлэл",
        paragraphs: [
          "Нийтэд нээлттэй хуудсанд хэрэглэгчийн үйлдлийг хянах болон зар сурталчилгааны күүки ашигладаггүй. Мөн бид вэб аналитик ашигладаггүй тул танаас зөвшөөрөл хүсэх цонх гарч ирэхгүй. Вэбсайт ажиллахад зайлшгүй шаардлагатай дараах мэдээллийг л таны хөтөчид хадгална:",
        ],
        items: [
          "ajet-trip-v1 (sessionStorage): дараагийн хүсэлтээ илгээхдээ дахин бичих шаардлагагүй байхаар таны оруулсан аяллын болон холбоо барих мэдээллийг түр хадгална. Энэ табыг хаахад мэдээлэл устна.",
          "ajet-banner-closed (localStorage): таны хаасан мэдэгдлийг дахин харуулахгүйн тулд хаасан тухай мэдээллийг хадгална.",
          "Cloudflare-ийн аюулгүй байдлын күүки (жишээ нь __cf_bm): автомат программын хандалтыг шүүхэд ашиглаж болно. Хүчинтэй хугацаа нь 30 минутаас хэтрэхгүй.",
          "Ажилтны нэвтрэлтийн күүки (CF_Authorization болон засварлах горим): зөвхөн A-JET-ийн ажилтан удирдлагын хэсэгт нэвтрэхэд үүснэ.",
        ],
      },
      {
        id: "security", heading: "Мэдээллийг хэрхэн хамгаалдаг вэ",
        paragraphs: [
          "Вэбсайт зөвхөн шифрлэсэн HTTPS холболтоор ажиллана. Удирдлагын хэсэгт зөвхөн нэвтрэх эрхтэй, тодорхой үүрэг хүлээсэн ажилтан нэвтэрнэ. Хүсэлтэд оруулсан өөрчлөлт бүрийг бүртгэнэ. Үнийн саналын холбоос зөвхөн танд зориулагдсан бөгөөд тодорхой хугацаанд нэг удаа ашиглах боломжтой. Ямар ч систем 100% аюулгүй биш тул паспорт, төлбөрийн картын мэдээлэл, нууц үгээ маягтаар огт илгээхгүй байхыг анхаарна уу.",
        ],
      },
      {
        id: "rights", heading: "Таны эрх",
        items: [
          "Бид таны талаар ямар мэдээлэл хадгалж байгааг мэдэх, хуулбарыг нь авах.",
          "Буруу мэдээллээ засуулах.",
          "Хуулиар хадгалах үүрэггүй мэдээллээ устгуулах.",
          "Өгсөн зөвшөөрлөө цуцлах.",
          "Гомдол гаргах: эхлээд бидэнтэй холбогдоно уу. Гомдлыг тань шийдвэрлээгүй бол та Хүний эрхийн үндэсний комисст хандах эрхтэй.",
        ],
        paragraphs: ["Бид таны хүсэлтэд хуульд заасан хугацаанд багтаан аль болох шуурхай хариу өгнө. Мэдээллийг тань өгөхөөс өмнө хүсэлт гаргасан хүн та мөн эсэхийг нягталж болно."],
      },
      {
        id: "changes", heading: "Бодлогын өөрчлөлт",
        paragraphs: ["Вэбсайт эсвэл хуульд өөрчлөлт орвол бид энэхүү бодлого болон хуудасны эхэнд буй огноог шинэчилнэ."],
      },
    ],
  },
  en: {
    kicker: "PRIVACY POLICY",
    title: "Your information and cookies",
    lede: "What this website collects, why, who it is shared with, how long it is kept and what your rights are.",
    updated: "Last updated",
    controller: "A-JET",
    contents: "Contents",
    contactHeading: "Contact us",
    contactIntro: "To see, correct or delete your information, or to ask about this policy, contact us below. Include your request reference if you have one.",
    phone: "Phone", email: "Email", address: "Address",
    sections: [
      {
        id: "who", heading: "Who we are",
        paragraphs: [
          "This website is run by A-JET (\"we\"). We are responsible for the personal information you send through it. This policy is written to meet Mongolia's Law on Personal Data Protection.",
        ],
      },
      {
        id: "collect", heading: "What we collect",
        paragraphs: ["We only collect what you type into a form:"],
        items: [
          "Flight and service requests: name, phone, email (optional), organisation, where from and to, a point you chose on the map, date, time, number of passengers, extras and your notes.",
          "Medical transport: where to collect the patient, how many people come along and, if you write it, the patient's condition and equipment needed. Health details are sensitive, so please give only what is needed to arrange the transfer.",
          "Work with us and job interest: name, email, phone, area of interest, experience, an attached CV (PDF), and for partner and investor enquiries your organisation and message.",
          "Technical data: when you send a form, your IP address is used to stop repeated sending. We do not store the IP address itself, only a one-way hash of it, for up to one day.",
        ],
      },
      {
        id: "use", heading: "How we use it",
        items: [
          "To review your request, plan the flight, prepare and send a quote and contact you.",
          "To carry out confirmed flights and orders and schedule our helicopters.",
          "To protect the website from bots and misuse.",
          "To meet our legal accounting and aviation record-keeping duties.",
        ],
        paragraphs: ["We do not use your information for advertising and we never sell it. Sending a request does not confirm a booking."],
      },
      {
        id: "share", heading: "Who we share it with",
        paragraphs: ["Only authorised A-JET staff see your information. To provide the service, it passes to these providers, only as far as needed:"],
        items: [
          "Cloudflare: hosting and protecting the website (bot check), staff sign-in and file storage.",
          "Our database provider: storing requests and orders.",
          "Resend (email), Telegram and a mobile operator (SMS): alerting our staff to new requests and sending you your quote.",
          "OpenStreetMap and Esri: your browser loads map images directly from them, so they see your IP address.",
          "Medical partners: if you choose SOS Medica Mongolia or Intermed for medical transport, we share the patient details with that partner to arrange the transfer together.",
          "Authorities, when the law requires it.",
        ],
      },
      {
        id: "keep", heading: "How long we keep it",
        items: [
          "Requests and orders are kept until the service is complete, then for as long as the law requires us to keep records. If you ask us to delete them, we delete what the law does not require us to keep.",
          "Job interest and CVs are kept until the hiring process ends, or until you ask us to delete them.",
          "IP address hashes are deleted automatically within a day.",
          "A shared journey link contains your chosen places, date and passenger count. Share it only with people you want to see it.",
        ],
      },
      {
        id: "cookies", heading: "Cookies and what is kept in your browser",
        paragraphs: [
          "The public pages use no tracking or advertising cookies, and we use no web analytics, so you will not see a consent pop-up. The site keeps only these strictly necessary items in your browser:",
        ],
        items: [
          "ajet-trip-v1 (sessionStorage): remembers the trip and contact details you entered, so you don't type them again for the next request. Deleted when you close the tab.",
          "ajet-banner-closed (localStorage): so a notice you closed is not shown again.",
          "A Cloudflare security cookie (such as __cf_bm): may be used to filter automated traffic; it lasts no longer than 30 minutes.",
          "Staff sign-in cookies (CF_Authorization and edit mode): only set when A-JET staff sign in to the admin.",
        ],
      },
      {
        id: "security", heading: "How we protect it",
        paragraphs: [
          "The website only works over encrypted HTTPS. Only staff with a sign-in and an assigned role can open the admin, and every change to a request is logged. Quote links are private, single-use and expire. No system is 100% secure, so please never send passports, payment card numbers or passwords through a form.",
        ],
      },
      {
        id: "rights", heading: "Your rights",
        items: [
          "To know what information we hold about you and get a copy.",
          "To have wrong information corrected.",
          "To have information deleted that the law does not require us to keep.",
          "To withdraw consent you have given.",
          "To complain: please contact us first. If it is not resolved, you can turn to the National Human Rights Commission of Mongolia.",
        ],
        paragraphs: ["We answer as soon as we can and within the time the law allows. We may check that it is really you before sharing your information."],
      },
      {
        id: "changes", heading: "Changes to this policy",
        paragraphs: ["If the website or the law changes, we update this policy and the date at the top."],
      },
    ],
  },
} satisfies Record<TextLocale, PrivacyText>);

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("privacy", privacyText);
