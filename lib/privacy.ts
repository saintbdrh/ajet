// Text of the privacy and cookie page (/privacy). Legal text: it is changed in code after review, not on the admin Text screen
// (docs/cms-text-inventory.md). It describes what the site actually does; when a form, an outside service or something kept in
// the browser is added or removed, update the matching section here.
// Still to come from the client: the company's registered legal name (`controller`) and a privacy contact; until then the page
// shows the contact phone and email from the Text screen.
import type { Locale } from "@/lib/i18n";
import { registerUiText } from "@/lib/ui-text-registry";

export const PRIVACY_UPDATED = "2026-11-30";

export type PrivacySection = { id: string; heading: string; paragraphs?: string[]; items?: string[] };

type PrivacyText = {
  kicker: string; title: string; lede: string; updated: string; controller: string;
  contents: string; contactHeading: string; contactIntro: string; phone: string; email: string; address: string;
  sections: PrivacySection[];
};

export const privacyText: Record<Locale, PrivacyText> = {
  mn: {
    kicker: "НУУЦЛАЛЫН БОДЛОГО",
    title: "Таны мэдээлэл ба күүки",
    lede: "Энэ вэбсайт ямар мэдээлэл цуглуулдаг, түүнийг юунд ашиглаж, хэнтэй хуваалцдаг, хэр удаан хадгалдаг, таны эрх юу болохыг энд тайлбарлав.",
    updated: "Сүүлд шинэчилсэн",
    controller: "A-JET",
    contents: "Агуулга",
    contactHeading: "Бидэнтэй холбогдох",
    contactIntro: "Мэдээллээ үзэх, засуулах, устгуулах, эсвэл энэ бодлогын талаар асуух бол доорх хаягаар холбогдоно уу. Хүсэлтийн дугаар байвал хамт бичээрэй.",
    phone: "Утас", email: "И-мэйл", address: "Хаяг",
    sections: [
      {
        id: "who", heading: "Бид хэн бэ",
        paragraphs: [
          "Энэ вэбсайтыг A-JET (цаашид «бид») ажиллуулдаг. Вэбсайтаар илгээсэн таны хувийн мэдээллийг бид хариуцан хамгаална. Энэ бодлого нь Монгол Улсын Хувь хүний мэдээлэл хамгаалах тухай хуульд нийцүүлэн бичигдсэн.",
        ],
      },
      {
        id: "collect", heading: "Бид ямар мэдээлэл цуглуулдаг вэ",
        paragraphs: ["Бид зөвхөн таны өөрөө маягтад оруулсан мэдээллийг авна:"],
        items: [
          "Нислэгийн болон үйлчилгээний хүсэлт: нэр, утас, и-мэйл (заавал биш), байгууллага, хаанаас хаашаа нисэх, газрын зураг дээр сонгосон цэг, огноо, цаг, зорчигчийн тоо, нэмэлт үйлчилгээ болон таны бичсэн тэмдэглэл.",
          "Эмнэлгийн тээвэр: өвчтөнийг авах газар, дагалдах хүний тоо, хэрэв та бичвэл өвчтөний байдал ба шаардлагатай тоног төхөөрөмж. Эрүүл мэндийн мэдээлэл нь эмзэг мэдээлэл тул зөвхөн тээвэрлэлтийг зохион байгуулахад зайлшгүй хэрэгтэйг нь бичнэ үү.",
          "Мерч захиалга: нэр, утас, и-мэйл, хүргэлтийн хаяг, сонгосон бараа.",
          "Хамтран ажиллах болон ажлын хүсэлт: нэр, и-мэйл, утас, сонирхсон чиглэл, туршлагын тайлбар, хавсаргасан CV (PDF), мөн түнш, хөрөнгө оруулагчийн хүсэлтэд байгууллага ба зурвас.",
          "Техникийн мэдээлэл: маягт илгээхэд таны IP хаягийг хэт олон удаа илгээхээс сэргийлэхэд ашиглана. Бид IP хаягийг шууд хадгалдаггүй, зөвхөн буцаан тайлах боломжгүй хэлбэрт (hash) хувиргаж нэг хоног хүртэл хадгална.",
        ],
      },
      {
        id: "use", heading: "Мэдээллийг юунд ашигладаг вэ",
        items: [
          "Таны хүсэлтийг хянах, нислэг төлөвлөх, үнийн санал бэлтгэж илгээх, тантай холбогдох.",
          "Батлагдсан нислэг, захиалгыг гүйцэтгэх, нисдэг тэрэгний хуваарь гаргах.",
          "Вэбсайтыг роботын болон хууль бус ашиглалтаас хамгаалах.",
          "Хуулиар хүлээсэн нягтлан бодох бүртгэл, нисэхийн бүртгэлийн үүргээ биелүүлэх.",
        ],
        paragraphs: ["Бид таны мэдээллийг зар сурталчилгаанд ашиглахгүй, бусдад худалдахгүй. Хүсэлт илгээснээр захиалга автоматаар баталгаажихгүй."],
      },
      {
        id: "share", heading: "Хэнтэй хуваалцдаг вэ",
        paragraphs: ["Таны мэдээллийг A-JET-ийн эрх бүхий ажилтнууд л үзнэ. Үйлчилгээг үзүүлэхийн тулд дараах үйлчилгээ үзүүлэгчдэд шаардлагатай хэмжээгээр дамжина:"],
        items: [
          "Cloudflare: вэбсайтыг байршуулах, хамгаалах (роботын шалгалт), ажилтны нэвтрэлт, файл хадгалах.",
          "Өгөгдлийн сангийн үйлчилгээ үзүүлэгч: хүсэлт, захиалгыг хадгалах.",
          "Resend (и-мэйл), Telegram болон гар утасны оператор (SMS): шинэ хүсэлтийн талаар манай ажилтнуудад мэдэгдэх, танд үнийн санал илгээх.",
          "OpenStreetMap ба Esri: газрын зургийн зургийг таны хөтөч эдгээрээс шууд ачаална, тиймээс тэд таны IP хаягийг харна.",
          "Эмнэлгийн түнш: эмнэлгийн тээвэрт SOS Медика Монгол эсвэл Интермед эмнэлгийг сонговол тээвэрлэлтийг хамтран зохион байгуулахын тулд өвчтөний мэдээллийг тухайн байгууллагад өгнө.",
          "Хуулийн дагуу эрх бүхий байгууллага шаардсан тохиолдолд.",
        ],
      },
      {
        id: "keep", heading: "Хэр удаан хадгалдаг вэ",
        items: [
          "Хүсэлт, захиалгыг үйлчилгээ дуусах хүртэл, дараа нь хуулиар шаардсан бүртгэлийн хугацаанд хадгална. Та устгуулахыг хүсвэл хуулиар хадгалах үүрэггүй мэдээллийг устгана.",
          "Ажлын хүсэлт, CV-г сонгон шалгаруулалт дуусах хүртэл, эсвэл та өөрөө устгуулахыг хүсэх хүртэл хадгална.",
          "IP хаягийн hash нэг хоногийн дотор автоматаар устна.",
          "Хуваалцах аяллын холбоос нь сонгосон байршил, огноо, зорчигчийн тоог агуулдаг. Зөвхөн харуулах хүнтэйгээ хуваалцаарай.",
        ],
      },
      {
        id: "cookies", heading: "Күүки ба хөтөчид хадгалах мэдээлэл",
        paragraphs: [
          "Нийтэд нээлттэй хуудсууд хянах, зар сурталчилгааны күүки ашигладаггүй, бид вэб аналитик ашигладаггүй. Тиймээс таны зөвшөөрөл асуух цонх гарахгүй. Сайт ажиллахад зайлшгүй хэрэгтэй дараах зүйлсийг таны хөтөчид хадгална:",
        ],
        items: [
          "ajet-trip-v1 (sessionStorage): таны бөглөсөн аяллын мэдээлэл болон холбоо барих мэдээллийг дараагийн хүсэлтэд дахин бичихгүйн тулд санана. Энэ табыг хаахад устна.",
          "ajet-cart-v1 (localStorage): мерчийн сагс. Захиалга илгээх эсвэл сагсаа хоослоход устна.",
          "ajet-banner-closed (localStorage): та хаасан мэдэгдлийг дахин харуулахгүйн тулд.",
          "Cloudflare-ийн аюулгүй байдлын күүки (жишээ нь __cf_bm): робот урсгалыг шүүхэд хэрэглэгдэж болох, 30 минутаас ихгүй хугацаатай.",
          "Ажилтны нэвтрэлтийн күүки (CF_Authorization болон засварлах горим): зөвхөн A-JET-ийн ажилтан админд нэвтрэхэд үүснэ.",
        ],
      },
      {
        id: "security", heading: "Мэдээллийг хэрхэн хамгаалдаг вэ",
        paragraphs: [
          "Вэбсайт зөвхөн шифрлэгдсэн HTTPS холболтоор ажилладаг. Админ хэсэгт зөвхөн нэвтрэх эрх, үүрэг олгогдсон ажилтан орно, хүсэлтийн өөрчлөлт бүрийг бүртгэнэ. Үнийн саналын холбоос нь хувийн, нэг удаагийн, хугацаатай байна. Ямар ч систем 100% аюулгүй биш тул паспорт, төлбөрийн карт, нууц үгийг маягтаар бүү илгээгээрэй.",
        ],
      },
      {
        id: "rights", heading: "Таны эрх",
        items: [
          "Бидэнд байгаа өөрийн мэдээллийг мэдэх, хуулбар авах.",
          "Буруу мэдээллээ засуулах.",
          "Хуулиар хадгалах үүрэггүй мэдээллээ устгуулах.",
          "Өгсөн зөвшөөрлөө цуцлах.",
          "Гомдол гаргах: эхлээд бидэнтэй холбогдоно уу. Шийдвэрлэгдээгүй бол Хүний эрхийн үндэсний комисст хандах эрхтэй.",
        ],
        paragraphs: ["Бид таны хүсэлтэд аль болох хурдан, хуулийн хугацаанд хариу өгнө. Таны мэдээллийг өгөхөөс өмнө таныг мөн эсэхийг шалгаж магадгүй."],
      },
      {
        id: "changes", heading: "Энэ бодлогын өөрчлөлт",
        paragraphs: ["Вэбсайт эсвэл хууль өөрчлөгдвөл энэ бодлогыг шинэчилж, дээр бичсэн огноог өөрчилнө."],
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
          "Merch orders: name, phone, email, delivery address and the items.",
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
          "ajet-cart-v1 (localStorage): your merch cart. Cleared when you send the order or empty the cart.",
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
};

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("privacy", privacyText);
