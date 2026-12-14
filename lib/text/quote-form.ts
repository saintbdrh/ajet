// The step request form (components/QuoteForm.tsx). Built-in wording; the admin Text screen can change every string here (lib/ui-dictionaries.ts).
import { registerUiText } from "@/lib/ui-text-registry";

export const quoteFormText = {
  en: {
    eyebrow: ["01 / YOUR TRIP", "02 / YOUR NEEDS", "03 / YOUR DETAILS"],
    title: ["Where and when would you like to fly?", "Who is coming, and what do you need?", "How can we reach you?"],
    description: ["Choose the service, the route and the day.", "The number of people, any extras, and anything we should know.", "Check your request, then send it."],
    from: "Departure", to: "Destination", date: "Preferred date", time: "Preferred departure time",
    select: "Select aircraft (optional)", noPreference: "No preference", noAircraft: "Send us your route. Our team will advise on suitable aircraft after reviewing availability and flight requirements.",
    round: "Return journey", pax: "Passengers", notes: "Luggage or other requirements (optional)",
    name: "Full name", phone: "Phone", email: "Email (optional)", org: "Company (optional)",
    review: "Your journey", reviewAircraft: "Aircraft preference", reviewRound: "Return journey", yes: "Yes", no: "No",
    back: "Back", continue: "Continue", submit: "Send request", sending: "Sending request…",
    successTitle: "We have received your request", reference: "Reference", successBody: "Our team will review your request and contact you. Service availability and bookings are confirmed separately.",
    copyReference: "Copy the reference", home: "Back to the home page",
    stepOf: "of", progress: "Request progress", chosen: "Your choice", bonus: "Add-on", flexibleTime: "Flexible time", noDate: "No date chosen yet",
  },
  mn: {
    eyebrow: ["01 / АЯЛАЛ", "02 / ХЭРЭГЦЭЭ", "03 / ХОЛБОО БАРИХ"],
    title: ["Хаашаа, хэзээ нисэх вэ?", "Хэдэн хүн, юу хэрэгтэй вэ?", "Тантай хэрхэн холбогдох вэ?"],
    description: ["Үйлчилгээ, чиглэл, өдрөө сонгоно уу.", "Хүний тоо, нэмэлт үйлчилгээ, бусад хүсэлтээ бичнэ үү.", "Хүсэлтээ шалгаад илгээнэ үү."],
    from: "Хаанаас", to: "Хаашаа", date: "Нисэх өдөр", time: "Нисэх цаг",
    select: "Нисдэг тэрэг сонгох (заавал биш)", noPreference: "Багийн зөвлөгөө авна", noAircraft: "Чиглэлээ илгээгээрэй. Манай баг нислэгийн шаардлага, тухайн өдрийн боломжийг шалгаад тохирох нисдэг тэрэгний талаар мэдээлэл өгнө.",
    round: "Буцах нислэгтэй", pax: "Зорчигчдын тоо", notes: "Ачаа болон бусад хүсэлт (заавал биш)",
    name: "Овог нэр", phone: "Утас", email: "И-мэйл (заавал биш)", org: "Байгууллага (заавал биш)",
    review: "Аяллын мэдээлэл", reviewAircraft: "Сонгосон нисдэг тэрэг", reviewRound: "Буцах нислэг", yes: "Тийм", no: "Үгүй",
    back: "Буцах", continue: "Үргэлжлүүлэх", submit: "Хүсэлт илгээх", sending: "Хүсэлт илгээж байна...",
    successTitle: "Таны хүсэлтийг хүлээн авлаа", reference: "Дугаар", successBody: "Манай баг хүсэлтийг хянаад тантай холбогдоно. Үйлчилгээний боломж болон захиалгыг тусад нь баталгаажуулна.",
    copyReference: "Дугаарыг хуулах", home: "Нүүр хуудас руу буцах",
    stepOf: "/", progress: "Хүсэлтийн явц", chosen: "Таны сонголт", bonus: "Нэмэлт", flexibleTime: "Уян хатан цаг", noDate: "Огноо сонгоогүй байна",
  },
} as const;

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("quoteForm", quoteFormText);
