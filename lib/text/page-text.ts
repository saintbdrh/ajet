// Small pieces of wording ({n}, {label}: filled in by the page) that used to sit in the components themselves (menus, labels, notes), grouped by where they show.
// The admin Text screen can change every string here ("All other text", lib/ui-text-registry.ts).
import { registerUiText } from "@/lib/ui-text-registry";

export const pageText = {
  mn: {
    header: {
      home: "Нүүр",
      blog: "Мэдээлэл",
      contact: "Холбоо барих",
      companyProfile: "Байгууллагын танилцуулга",
      safetyCertificates: "Аюулгүй ажиллагаа, гэрчилгээ",
      lounge: "Лоунж",
      workWithUs: "Бидэнтэй хамтран ажиллах",
      socialMedia: "Сошиал сувгууд",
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
      socialMedia: "Сошиал сувгууд",
      linksToOurSocial: "Манай сошиал сувгуудын холбоос удахгүй нэмэгдэнэ.",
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
      weatherSource: "Нисэхийн цаг уурын төв",
      weatherMap: "Монгол орон дахь салхины зураглал, Улаанбаатар төвтэй",
    },
    bookingDialog: {
      bookYourFlight: "Нислэгээ захиалах",
      close: "Хаах",
    },
    locationPicker: {
      district: "дүүрэг",
      soum: "сум",
    },
    serviceRequest: {
      partners: "Хамтрагчид",
      partner: "Хамтрагч",
      ulaanbaatar: "Улаанбаатар",
      tsonjinBoldog: "Цонжин болдог",
    },
    homeSections: {
      theAJetEc145: "Нуурын эрэгт буусан A-JET EC145",
    },
    fleet: {
      theAJetEc145: "Ойн дундах буух талбайд зогсож буй A-JET EC145 (JU5598)",
    },
    shop: {
      toOrderCall: "Захиалахын тулд залгана уу:",
    },
    lakeTour: {
      totalFor: "{n} хүний нийт үнэ",
      perPersonIn: "{n} хүнээр тооцвол нэг хүний",
      schematicNotTheActual: "Схем зураг · бодит нислэгийн зам биш",
      tourPrice: "Аяллын үнэ",
      photo: "Зураг",
    },
    value: {
      toBeConfirmed: "(баталгаажуулах шаардлагатай)",
    },
    quoteForm: {
      fillIn: "\"{label}\" талбарыг бөглөнө үү.",
      tooShort: "\"{label}\" хэт богино байна.",
      outOfRange: "\"{label}\" зөвшөөрөгдөх хязгаараас гарсан байна.",
      pickUpLocation: "Авах байршил",
      serviceLocation: "Үйлчилгээний байршил",
      destinationPurpose: "Очих газар / зорилго",
      occasionProject: "Арга хэмжээ / төслийн товч",
      rentalDate: "Түрээслэх өдөр",
      preferredDate: "Үйлчилгээний огноо",
      preferredTime: "Хүссэн цаг",
      passengers: "Зорчигчийн тоо",
      guestsParticipants: "Зочин / оролцогчдын тоо",
      whatAreYouPlanning: "Юу, хэзээ төлөвлөж байна вэ?",
      chooseTheServiceThe: "Үйлчилгээ, байршил, өдрөө сонгоно уу.",
      pleaseChooseADate: "Нисэх өдрөө сонгоно уу.",
      pleaseEnterAValid: "И-мэйл хаягаа зөв бичнэ үү (жишээ: name@example.com).",
      pleaseEnterAValid2: "Утасны дугаараа зөв бичнэ үү (жишээ: 9911 2233).",
      vehicleAvailabilityAndTerms: "Машин түрээсийн боломж, нөхцөлийг манай баг таны хүсэлтээр баталгаажуулна.",
      aFlightIsNot: "Энэ хүсэлтэд нислэг автоматаар орохгүй. Агаарын зураг авалт хийх бол нисдэг тэрэгний үйлчилгээг үндсэн сонголт болгож, зураг авалтыг нэмэлтээр сонгоорой.",
      edit: "Засах",
      yourDetailsAreUsed: "Таны мэдээллийг хүсэлтийг хянаж, тантай холбогдоход ашиглана.",
      aboutYourInformation: "Мэдээллийн нууцлал",
    },
    quoteResponse: {
      privateServiceQuote: "ҮЙЛЧИЛГЭЭНИЙ ҮНИЙН САНАЛ",
      reviewYourServiceProposal: "Үйлчилгээний саналаа шалгана уу",
      guestsParticipants: "Зочин / оролцогч",
      locationBrief: "Байршил / төслийн товч",
      date: "Огноо",
      time: "Цаг",
      quoteApprovedOurService: "Саналыг зөвшөөрлөө. Үйлчилгээний баг захиалгыг тусад нь баталгаажуулна.",
      yourServiceBookingHas: "Үйлчилгээний захиалга баталгаажлаа.",
    },
    requestFeedback: {
      tooManyAttemptsPlease: "Хэт олон оролдлого хийсэн байна. Түр хүлээгээд дахин оролдоно уу. Мэдээлэл тань хэвээр байна.",
      pleaseCompleteTheVerification: "Баталгаажуулалтыг дахин хийгээд хүсэлтээ илгээнэ үү.",
      enquiriesAreTemporarilyUnavailable: "Хүсэлтийг одоогоор хүлээн авах боломжгүй байна. Мэдээлэл тань энэ хуудсанд хэвээр байгаа тул дараа дахин оролдоно уу.",
      weCouldNotConfirm: "Хүсэлт амжилттай илгээгдсэн эсэхийг баталгаажуулж чадсангүй. Мэдээллээ хэвээр үлдээгээд дахин оролдоно уу.",
    },
    shopPrice: {
      priceOnRequest: "Үнийг лавлана уу",
    },
    lakeTourPrice: {
      people: "хүн",
    },
    error: {
      couldNotLoad: "Энэ хуудсыг ачаалж чадсангүй.",
      tryInAMoment: "Түр хүлээгээд дахин оролдоно уу.",
      tryAgain: "Дахин оролдох",
      returnHome: "Нүүр хуудас",
    },
    gallery: {
      photographs: "Нисдэг тэрэгний зургууд",
      close: "Хаах",
      previous: "Өмнөх зураг",
      next: "Дараах зураг",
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
      safetyCertificates: "Safety Certificates",
      lounge: "Lounge",
      workWithUs: "Work With Us",
      socialMedia: "Social Media",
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
      socialMedia: "Social media",
      linksToOurSocial: "Links to our social channels are coming soon.",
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
      weatherSource: "Aviation Meteorological Center",
      weatherMap: "Wind map across Mongolia, centered on Ulaanbaatar",
    },
    bookingDialog: {
      bookYourFlight: "Book your flight",
      close: "Close",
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
      photo: "Photo",
    },
    value: {
      toBeConfirmed: "(to be confirmed)",
    },
    quoteForm: {
      fillIn: "Please fill in \"{label}\".",
      tooShort: "\"{label}\" is too short.",
      outOfRange: "\"{label}\" is outside the allowed range.",
      pickUpLocation: "Pick-up location",
      serviceLocation: "Service location",
      destinationPurpose: "Destination / purpose",
      occasionProject: "Occasion / project",
      rentalDate: "Rental date",
      preferredDate: "Preferred date",
      preferredTime: "Preferred time",
      passengers: "Passengers",
      guestsParticipants: "Guests / participants",
      whatAreYouPlanning: "What are you planning, and when?",
      chooseTheServiceThe: "Choose the service, the place and the day.",
      pleaseChooseADate: "Please choose a date.",
      pleaseEnterAValid: "Please enter a valid email (for example name@example.com).",
      pleaseEnterAValid2: "Please enter a valid phone number (for example 9911 2233).",
      vehicleAvailabilityAndTerms: "Vehicle availability and terms are confirmed by our team with your request.",
      aFlightIsNot: "A flight is not automatically included. For an aerial shoot, choose helicopter charter as your main service and add photography.",
      edit: "Edit",
      yourDetailsAreUsed: "Your details are used to review this enquiry and contact you.",
      aboutYourInformation: "About your information",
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
    lakeTourPrice: {
      people: "people",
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
} as const;

registerUiText("pageText", pageText);
