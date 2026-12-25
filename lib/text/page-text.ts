// Small pieces of wording ({n}, {label}: filled in by the page) that used to sit in the components themselves (menus, labels, notes), grouped by where they show.
// The admin Text screen can change every string here ("All other text", lib/ui-text-registry.ts).
import { registerUiText } from "@/lib/ui-text-registry";
import { withZh } from "@/lib/zh";

export const pageText = withZh({
  mn: {
    header: {
      home: "Нүүр",
      blog: "Мэдээлэл",
      contact: "Холбоо барих",
      companyProfile: "Компанийн танилцуулга",
      safetyCertificates: "Аюулгүй байдал, гэрчилгээ",
      workWithUs: "Хамтран ажиллах",
      bookNow: "Захиалах",
      mainNavigation: "Үндсэн цэс",
      close: "Хаах",
      menu: "Цэс",
    },
    footer: {
      photoCredits: "Зургийн эх сурвалж",
    },
    about: {
      partners: "Хамтрагч байгууллагууд",
      workTitle: "Бидний ажил",
      socialMedia: "Нийгмийн сүлжээ",
      whyTitle: "Яагаад A-JET вэ?",
      whyPoints: [
        { title: "25 жилийн туршлага", body: "Манай баг Монголд нисдэг тэрэгний нислэг үйлдсэн 25 жилийн туршлагатай." },
        { title: "Airbus EC145", body: "Хоёр хөдөлгүүртэй нисдэг тэрэг. Хоёр нисдэг тэргээр 16 хүртэлх зорчигч хамт ниснэ." },
        { title: "Таны хуваарьт нийцсэн", body: "Ажил хэрэг, аяллын нислэгийг таны хуваарь, хэрэгцээнд нийцүүлнэ." },
      ],
    },
    estimate: {
      planYourJourney: "Аяллаа төлөвлөх",
    },
    layout: {
      skipToContent: "Үндсэн агуулга руу",
      close: "Хаах",
    },
    home: {
      aJetInNumbers: "A-JET тоогоор",
      weatherTitle: "Цаг агаар",
      weatherMap: "Улаанбаатар хотыг төв болгосон Монгол орны салхины зураглал",
    },
    locationPicker: {
      district: "дүүрэг",
      soum: "сум",
    },
    serviceRequest: {
      partners: "Хамтрагчид",
      partner: "Хамтрагч",
      ulaanbaatar: "Улаанбаатар",
      tsonjinBoldog: "Цонжин Болдог",
    },
    homeSections: {
      theAJetEc145: "Нуурын эрэгт буусан A-JET EC145",
      partnersTitle: "Хамтрагчид",
      // The small label above each blog and partner card on the home page (it was English on every language, 25 December 2026).
      blogLabel: "Мэдээ",
      partnerLabel: "Хамтрагч",
    },
    fleet: {
      theAJetEc145: "Ойн дундах буух талбайд зогсож буй A-JET EC145 (JU5598)",
    },
    shop: {
      toOrderCall: "Захиалга өгөх бол залгана уу:",
    },
    lakeTour: {
      totalFor: "{n} хүний нийт үнэ",
      perPersonIn: "{n} хүнээр тооцвол нэг хүнд",
      schematicNotTheActual: "Тойм зураг · нислэгийн бодит зам биш",
      tourPrice: "Аяллын үнэ",
    },
    value: {
      toBeConfirmed: "(баталгаажуулах шаардлагатай)",
    },
    safety: {
      certificateHeading: "Гэрчилгээ",
      certificateScanAlt: "Иргэний нисэхийн ерөнхий газраас A-JET-д олгосон агаарын тээвэрлэгчийн AT-015 дугаартай гэрчилгээ",
    },
    quoteResponse: {
      privateServiceQuote: "ҮЙЛЧИЛГЭЭНИЙ ҮНИЙН САНАЛ",
      reviewYourServiceProposal: "Үйлчилгээний саналыг нягтална уу",
      guestsParticipants: "Зочин / оролцогч",
      locationBrief: "Байршил / төслийн товч",
      date: "Огноо",
      time: "Цаг",
      quoteApprovedOurService: "Та үнийн саналыг зөвшөөрлөө. Үйлчилгээний баг захиалгыг тань тусад нь баталгаажуулна.",
      yourServiceBookingHas: "Үйлчилгээний захиалга тань баталгаажлаа.",
    },
    requestFeedback: {
      tooManyAttemptsPlease: "Хэт олон удаа оролдсон байна. Түр хүлээгээд дахин оролдоно уу. Таны оруулсан мэдээлэл хэвээр байна.",
      pleaseCompleteTheVerification: "Баталгаажуулалтыг дахин хийж, хүсэлтээ илгээнэ үү.",
      enquiriesAreTemporarilyUnavailable: "Одоогоор хүсэлт хүлээн авах боломжгүй байна. Таны оруулсан мэдээлэл энэ хуудсанд хэвээр байна. Дараа дахин оролдоно уу.",
      weCouldNotConfirm: "Хүсэлтийг тань хүлээн авсан эсэхийг баталгаажуулж чадсангүй. Мэдээллээ өөрчлөлгүй дахин оролдоно уу.",
    },
    shopPrice: {
      priceOnRequest: "Үнийг лавлана уу",
    },
    error: {
      couldNotLoad: "Энэ хуудсыг ачаалж чадсангүй.",
      tryInAMoment: "Түр хүлээгээд дахин оролдоно уу.",
      tryAgain: "Дахин оролдох",
      returnHome: "Нүүрт буцах",
    },
    gallery: {
      photographs: "Нисдэг тэрэгний гэрэл зураг",
      close: "Хаах",
      previous: "Өмнөх зураг",
      next: "Дараагийн зураг",
    },
    // Mongolian only: English dates come from the browser's own date formatting.
    calendar: {
      weekdays: ["Ням", "Даваа", "Мягмар", "Лхагва", "Пүрэв", "Баасан", "Бямба"],
      weekdaysShort: ["Ня", "Да", "Мя", "Лх", "Пү", "Ба", "Бя"],
    },
  },
  en: {
    header: {
      home: "Home",
      blog: "Blog",
      contact: "Contact",
      companyProfile: "Company Profile",
      safetyCertificates: "Safety & Certificates",
      workWithUs: "Work With Us",
      bookNow: "Book Now",
      mainNavigation: "Main navigation",
      close: "Close",
      menu: "Menu",
    },
    footer: {
      photoCredits: "Photo credits",
    },
    about: {
      partners: "Partners",
      workTitle: "How we work",
      socialMedia: "Social media",
      whyTitle: "Why A-JET?",
      whyPoints: [
        { title: "25 years of experience", body: "A team with 25 years of helicopter operations in Mongolia." },
        { title: "Airbus EC145", body: "Twin-engine helicopters. With both aircraft, up to 16 passengers fly together." },
        { title: "Planned around you", body: "Business and leisure flights planned around your schedule and needs." },
      ],
    },
    estimate: {
      planYourJourney: "Plan your journey",
    },
    layout: {
      skipToContent: "Skip to content",
      close: "Close",
    },
    home: {
      aJetInNumbers: "A-JET in numbers",
      weatherTitle: "Weather",
      weatherMap: "Wind map across Mongolia, centered on Ulaanbaatar",
    },
    locationPicker: {
      district: "District",
      soum: "Soum",
    },
    serviceRequest: {
      partners: "Partners",
      partner: "Partner",
      ulaanbaatar: "Ulaanbaatar",
      tsonjinBoldog: "Tsonjin Boldog",
    },
    homeSections: {
      theAJetEc145: "The A-JET EC145 landed on a lakeshore",
      partnersTitle: "Partners",
      blogLabel: "Journal",
      partnerLabel: "Partner",
    },
    fleet: {
      theAJetEc145: "The A-JET EC145 (JU5598) on a helipad among the forest",
    },
    shop: {
      toOrderCall: "To order, call",
    },
    lakeTour: {
      totalFor: "Total for {n} people",
      perPersonIn: "Per person in a group of {n}",
      schematicNotTheActual: "Schematic · not the actual flight path",
      tourPrice: "Tour price",
    },
    value: {
      toBeConfirmed: "(to be confirmed)",
    },
    safety: {
      certificateHeading: "Certificate",
      certificateScanAlt: "A-JET's air operator certificate AT-015, issued by the Civil Aviation Authority of Mongolia",
    },
    quoteResponse: {
      privateServiceQuote: "PRIVATE SERVICE QUOTE",
      reviewYourServiceProposal: "Review your service proposal",
      guestsParticipants: "Guests / participants",
      locationBrief: "Location / brief",
      date: "Date",
      time: "Time",
      quoteApprovedOurService: "Quote approved. Our service team must still confirm the booking.",
      yourServiceBookingHas: "Your service booking has been confirmed.",
    },
    requestFeedback: {
      tooManyAttemptsPlease: "Too many attempts. Please wait before retrying. Your details are still here.",
      pleaseCompleteTheVerification: "Please complete the verification again and retry.",
      enquiriesAreTemporarilyUnavailable: "Enquiries are temporarily unavailable. Your details remain on this page; please retry later.",
      weCouldNotConfirm: "We could not confirm receipt. Keep your details unchanged and retry.",
    },
    shopPrice: {
      priceOnRequest: "Price on request",
    },
    error: {
      couldNotLoad: "We could not load this page.",
      tryInAMoment: "Please try again in a moment.",
      tryAgain: "Try again",
      returnHome: "Return home",
    },
    gallery: {
      photographs: "Aircraft photographs",
      close: "Close",
      previous: "Previous photograph",
      next: "Next photograph",
    },
  },
} as const);

registerUiText("pageText", pageText);
