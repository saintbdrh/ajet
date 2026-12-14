import type { Locale } from "@/lib/i18n";
import { registerUiText } from "@/lib/ui-text-registry";

/** Only these public journey ideas can seed an enquiry; URL text is never trusted as copy. */
export const journeyIdeas = {
  executive: { en: "Business travel: I would like to arrange a flight for a business trip or site visit. Please advise on scheduling and ground transfers.", mn: "Ажил хэргийн аялал эсвэл ажлын талбайн үзлэгт зориулж нислэг захиалах хүсэлтэй байна. Нислэгийн хуваарь болон угтах, үдэх тээврийн талаар мэдээлэл өгнө үү." },
  leisure: { en: "Private travel: I would like to plan a scenic helicopter flight in Mongolia. Please advise on routes and additional arrangements.", mn: "Монголын байгалийг нисдэг тэргээр үзэж аялах хүсэлтэй байна. Аяллын чиглэл болон нэмэлт үйлчилгээний талаар мэдээлэл өгнө үү." },
  partner: { en: "Travel partnership: I represent a hotel, travel company or organization and would like to arrange helicopter travel for our guests.", mn: "Зочид буудал, аяллын компани эсвэл байгууллагыг төлөөлж зочдодоо нисдэг тэрэгний аялал захиалах хүсэлтэй байна." },
  celebration: { en: "Special occasion: I would like to arrange a helicopter flight for a celebration. Please advise on photography, catering and ground transfers.", mn: "Хурим, ойн баяр эсвэл бусад онцгой үйл явдалд зориулж нислэг захиалах хүсэлтэй байна. Зураг авалт, хоолны үйлчилгээ, угтах, үдэх тээврийн талаар мэдээлэл өгнө үү." },
} as const;

export function journeyEnquiry(value: unknown, locale: Locale): { notes: string } | undefined {
  if (typeof value !== "string" || !Object.hasOwn(journeyIdeas, value)) return undefined;
  return { notes: journeyIdeas[value as keyof typeof journeyIdeas][locale] };
}

export const communicationCopy = {
  en: {
    commKicker: "TRAVEL YOUR WAY",
    commTitle: "A flight to suit your plans.",
    commIntro: "Travel for work, spend time with family or welcome guests to Mongolia. Tell us where you need to be and we will help plan the journey.",
    commExecutiveTitle: "Business travel",
    commExecutiveBody: "Plan flights for meetings and remote site visits. We will review your schedule, route and ground transfer needs.",
    commExecutiveLink: "Plan business travel",
    commLeisureTitle: "Private journeys",
    commLeisureBody: "See Mongolia from the air with family or friends. Choose a scenic flight or discuss a longer itinerary with our team.",
    commLeisureLink: "Plan a private journey",
    commPartnerTitle: "Travel partners",
    commPartnerBody: "Arrange helicopter travel for your guests. We work with hotels, tour operators and organizations to coordinate flights with their itineraries.",
    commPartnerLink: "Discuss a partnership",
    commSignatureKicker: "JOURNEY IDEAS",
    commSignatureTitle: "See more. Celebrate together.",
    commSignatureIntro: "Use these ideas as a starting point. We will confirm the route, available services and price in a written proposal.",
    commEscapeTitle: "A day in nature",
    commEscapeBody: "Fly over mountains and rivers, or plan a stop in the countryside. Ask us about picnic arrangements and places to stay along your route.",
    commCelebrationTitle: "A flight for a special occasion",
    commCelebrationBody: "Mark a wedding, anniversary or family celebration with a helicopter flight. Photography, catering and ground transfers can be discussed as part of your plans.",
    commSignatureLink: "Enquire about this journey",
    commCareKicker: "HOW TO BOOK",
    commCareTitle: "From your first enquiry to a confirmed flight.",
    commCare1Title: "Send your plans",
    commCare1Body: "Tell us your route, preferred dates, passenger numbers and any additional services you need.",
    commCare2Title: "Review your quote",
    commCare2Body: "Our team will review your request and send a written itinerary, service details, price and booking terms.",
    commCare3Title: "Confirm your booking",
    commCare3Body: "We will agree the details with you and complete the aircraft, crew, weather and landing checks before confirming the flight.",
    commCareLink: "Read about flight safety",
    commClosingTitle: "Where would you like to fly?",
    commClosingBody: "Send us your travel plans. Our team will review your request and prepare a written quote.",
    commClosingLink: "Request a quote",
  },
  mn: {
    commKicker: "ТАНЫ АЯЛАЛД",
    commTitle: "Төлөвлөгөөнд тань тохирсон нислэг.",
    commIntro: "Ажил хэргийн аялал, гэр бүлийн амралт эсвэл зочдын хөтөлбөртөө нислэг захиалаарай. Манай баг чиглэл, хуваарь, шаардлагатай үйлчилгээг тантай хамт төлөвлөнө.",
    commExecutiveTitle: "Ажил хэргийн аялал",
    commExecutiveBody: "Уулзалт, томилолт, алслагдсан ажлын талбайд очих нислэгээ төлөвлөөрэй. Чиглэл, хуваарь болон угтах, үдэх тээврийг манай багтай тохиролцоно.",
    commExecutiveLink: "Ажлын нислэг төлөвлөх",
    commLeisureTitle: "Гэр бүл, найз нөхдийн аялал",
    commLeisureBody: "Монгол орны байгалийг агаараас үзэж, ойр дотнын хүмүүстэйгээ аялаарай. Байгаль үзэх богино нислэг эсвэл олон хоногийн аяллын чиглэлээ бидэнтэй ярилцаарай.",
    commLeisureLink: "Аялал төлөвлөх",
    commPartnerTitle: "Аялал жуулчлалын түншлэл",
    commPartnerBody: "Зочид буудал, аяллын компани, байгууллагын зочдод зориулсан нислэг. Бид нислэгийн хуваарийг зочдын тань аяллын хөтөлбөртэй уялдуулан төлөвлөнө.",
    commPartnerLink: "Хамтран ажиллах хүсэлт",
    commSignatureKicker: "АЯЛЛЫН САНАА",
    commSignatureTitle: "Байгальд аялах уу, баяраа тэмдэглэх үү?",
    commSignatureIntro: "Эдгээр санаанаас аяллаа эхлүүлээрэй. Чиглэл, багтах үйлчилгээ, үнэ болон нөхцөлийг манай баг бичгээр өгөх саналд тодорхой тусгана.",
    commEscapeTitle: "Байгальд өнгөрүүлэх нэг өдөр",
    commEscapeBody: "Уулс, гол мөрнийг агаараас харах эсвэл хөдөө бууж амрах аялал төлөвлөөрэй. Замдаа зоог барих, хоноглох боломжийн талаар манай багаас лавлаарай.",
    commCelebrationTitle: "Онцгой өдөрт зориулсан нислэг",
    commCelebrationBody: "Хурим, ойн баяр, гэр бүлийн тэмдэглэлт өдрөө нисдэг тэрэгний аяллаар чимээрэй. Зураг авалт, хоолны үйлчилгээ, угтах, үдэх тээврийг хамт захиалах боломжийг бидэнтэй ярилцаарай.",
    commSignatureLink: "Энэ аяллын талаар лавлах",
    commCareKicker: "ЗАХИАЛГА ӨГӨХ ДАРААЛАЛ",
    commCareTitle: "Хүсэлтээс баталгаажсан нислэг хүртэл.",
    commCare1Title: "Аяллын мэдээллээ илгээнэ",
    commCare1Body: "Хаанаас хаашаа, хэзээ, хэдэн хүн аялах болон нэмэлт үйлчилгээний хэрэгцээгээ бичээрэй.",
    commCare2Title: "Үнийн саналтай танилцана",
    commCare2Body: "Манай баг хүсэлтийг тань хянаж, аяллын хөтөлбөр, үйлчилгээний дэлгэрэнгүй, үнэ болон захиалгын нөхцөлийг бичгээр илгээнэ.",
    commCare3Title: "Захиалгаа баталгаажуулна",
    commCare3Body: "Аяллын нөхцөлийг тантай тохиролцоно. Нисдэг тэрэг, багийн бэлэн байдал, цаг агаар, буух талбайг шалгасны дараа нислэгийг баталгаажуулна.",
    commCareLink: "Аюулгүй ажиллагаатай танилцах",
    commClosingTitle: "Та хаашаа нисэхийг хүсэж байна вэ?",
    commClosingBody: "Аяллын мэдээллээ илгээгээрэй. Манай баг хүсэлтийг тань хянаж, үнийн саналыг бичгээр хүргэнэ.",
    commClosingLink: "Үнийн санал авах",
  },
} as const;

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("communication", communicationCopy);
registerUiText("journeyIdeas", journeyIdeas);
