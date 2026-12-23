import type { Locale } from "@/lib/i18n";
import { registerUiText } from "@/lib/ui-text-registry";
import { withZh } from "@/lib/zh";
import { loc } from "@/lib/zh";

/** Only these public journey ideas can seed an enquiry; URL text is never trusted as copy. */
export const journeyIdeas = {
  executive: { en: "Business travel: I would like to arrange a flight for a business trip or site visit. Please advise on scheduling and ground transfers.", mn: "Ажил хэргийн аялал эсвэл ажлын талбайн үзлэгт зориулж нислэг захиалах хүсэлтэй байна. Нислэгийн хуваарь, угтах, үдэх тээврийн талаар мэдээлэл өгнө үү." },
  leisure: { en: "Private travel: I would like to plan a scenic helicopter flight in Mongolia. Please advise on routes and additional arrangements.", mn: "Монгол орны байгалийг нисдэг тэргээр тольдон аялах хүсэлтэй байна. Аяллын чиглэл, нэмэлт үйлчилгээний талаар мэдээлэл өгнө үү." },
  partner: { en: "Travel partnership: I represent a hotel, travel company or organisation and would like to arrange helicopter travel for our guests.", mn: "Зочид буудал, аяллын компани эсвэл байгууллагыг төлөөлж зочдодоо нисдэг тэрэгний аялал захиалах хүсэлтэй байна." },
  celebration: { en: "Special occasion: I would like to arrange a helicopter flight for a celebration. Please advise on photography, catering and ground transfers.", mn: "Хурим, ойн баяр эсвэл бусад тэмдэглэлт үйл явдалд зориулж нислэг захиалах хүсэлтэй байна. Зураг авалт, хоолны үйлчилгээ болон автомашинаар тосох, хүргэх үйлчилгээний талаар мэдээлэл өгнө үү." },
} as const;

export function journeyEnquiry(value: unknown, locale: Locale): { notes: string } | undefined {
  if (typeof value !== "string" || !Object.hasOwn(journeyIdeas, value)) return undefined;
  return { notes: loc(journeyIdeas[value as keyof typeof journeyIdeas], locale) };
}

const communicationCopy = withZh({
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
    commPartnerBody: "Arrange helicopter travel for your guests. We work with hotels, tour operators and organisations to coordinate flights with their itineraries.",
    commPartnerLink: "Discuss a partnership",
    commSignatureKicker: "JOURNEY IDEAS",
    commSignatureTitle: "See more. Celebrate together.",
    commSignatureIntro: "Use these ideas as a starting point. We will set out the route, the services included, the price and the terms in a written proposal.",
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
    commTitle: "Таны төлөвлөгөөнд нийцсэн нислэг.",
    commIntro: "Ажил хэргийн аялал, гэр бүлийн амралт эсвэл зочдын хөтөлбөртөө нислэг захиална уу. Манай баг нислэгийн чиглэл, хуваарь, шаардлагатай үйлчилгээг тантай хамт төлөвлөнө.",
    commExecutiveTitle: "Ажил хэргийн аялал",
    commExecutiveBody: "Уулзалт, томилолтоор явах, алслагдсан ажлын талбайд очих нислэгийн чиглэл, хуваарь болон угтах, үдэх тээврийг тантай тохиролцоно.",
    commExecutiveLink: "Ажлын аялал төлөвлөх",
    commLeisureTitle: "Гэр бүл, найз нөхдийн аялал",
    commLeisureBody: "Ойр дотнын хүмүүстэйгээ Монгол орны байгалийг агаараас үзэх богино нислэг сонгох эсвэл олон хоногийн аяллын чиглэлээ манай багтай тохиролцох боломжтой.",
    commLeisureLink: "Аялал төлөвлөх",
    commPartnerTitle: "Аялал жуулчлалын түншлэл",
    commPartnerBody: "Бид зочид буудал, аяллын компани, бусад байгууллагатай хамтран зочдынх нь нисдэг тэрэгний нислэгийг аяллын хөтөлбөртэй нь уялдуулан төлөвлөнө.",
    commPartnerLink: "Хамтрах хүсэлт илгээх",
    commSignatureKicker: "АЯЛЛЫН САНАА",
    commSignatureTitle: "Байгальд аялах уу, баяраа тэмдэглэх үү?",
    commSignatureIntro: "Аяллаа төлөвлөхдөө дараах санаанаас сонгож болно. Манай баг нислэгийн чиглэл, үнэд багтах үйлчилгээ, үнэ, нөхцөлийг бичгээр хүргүүлэх үнийн саналд тодорхой тусгана.",
    commEscapeTitle: "Байгальд өнгөрүүлэх нэг өдөр",
    commEscapeBody: "Уулс, гол мөрнийг агаараас үзэх эсвэл хөдөө түр бууж амрахаар аяллаа төлөвлөж болно. Замдаа байгальд зоог барих, хоноглох боломжийг манай багаас лавлана уу.",
    commCelebrationTitle: "Тэмдэглэлт өдрийн нислэг",
    commCelebrationBody: "Хурим, ойн баяр, гэр бүлийн тэмдэглэлт өдрөөрөө нисдэг тэргээр аялах боломжтой. Зураг авалт, хоолны үйлчилгээ, автомашинаар тосох, хүргэх үйлчилгээг хамтад нь захиалах боломжийг биднээс лавлана уу.",
    commSignatureLink: "Энэ аяллын талаар лавлах",
    commCareKicker: "ЗАХИАЛГА ӨГӨХ ДАРААЛАЛ",
    commCareTitle: "Хүсэлтээс нислэг баталгаажих хүртэл.",
    commCare1Title: "Аяллын мэдээллээ илгээх",
    commCare1Body: "Хаанаас хаашаа, хэзээ, хэдэн хүн аялах, мөн ямар нэмэлт үйлчилгээ хэрэгтэйг бичнэ үү.",
    commCare2Title: "Үнийн саналтай танилцах",
    commCare2Body: "Манай баг хүсэлтийг тань нягтлаад аяллын хөтөлбөр, үйлчилгээний дэлгэрэнгүй мэдээлэл, үнэ, захиалгын нөхцөлийг бичгээр илгээнэ.",
    commCare3Title: "Захиалгаа баталгаажуулах",
    commCare3Body: "Аяллын нөхцөлийг тантай тохиролцоно. Нисдэг тэрэг болон нисэх багийн бэлэн байдал, цаг агаарын нөхцөл, буух талбайг шалгасны дараа нислэгийг баталгаажуулна.",
    commCareLink: "Аюулгүй байдал",
    commClosingTitle: "Та хаашаа нисэхийг хүсэж байна вэ?",
    commClosingBody: "Аяллын мэдээллээ илгээнэ үү. Манай баг хүсэлтийг тань нягталж, үнийн саналаа бичгээр хүргэнэ.",
    commClosingLink: "Үнийн санал авах",
  },
} as const);

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("communication", communicationCopy);
registerUiText("journeyIdeas", journeyIdeas);
