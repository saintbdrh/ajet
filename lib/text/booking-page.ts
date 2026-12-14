// The request page around the booking bar (components/booking/BookingPage.tsx). Built-in wording; the admin Text screen can change every string here (lib/ui-dictionaries.ts).
import { registerUiText } from "@/lib/ui-text-registry";

type Addon = "catering" | "transfers" | "camper" | "photography";
export const bookingPageText = {
  en: {
    continue: "Continue to your details", step: "Step 2 of 2", title: "Your details", intro: "How should we reach you with the quote?",
    name: "Full name", namePh: "Your name", phone: "Phone", phonePh: "9911 2233", email: "Email (optional)", emailPh: "name@example.com",
    org: "Company (optional)", orgPh: "Company name", addons: "Add to your flight (optional)",
    addon: { catering: "Catering", transfers: "Private transfer", camper: "Mobile camper", photography: "Photography" } as Record<Addon, string>,
    notes: "Anything we should know? (optional)", notesPh: "Luggage, special requests, landing site details",
    notConfirmed: "This is a request, not a confirmed booking.", send: "Send request", sending: "Sending…",
    tripTitle: "Your trip", tripType: "Trip", oneWay: "One way", ret: "Return", dates: "Dates", departure: "Departure", passengers: "Passengers", none: "None",
    addonsLabel: "Add-ons", edit: "Edit trip", talk: "Prefer to talk?", chooseRoute: "Choose a route", noDate: "No date yet",
    needTrip: "Choose where you fly to and the day first, in the bar above.", needName: "Please fill in your name.", needPhone: "Please enter a valid phone number (for example 9911 2233).",
    needEmail: "Please enter a valid email (for example name@example.com).",
    okTitle: "We have received your request", reference: "Reference", okBody: "Our team will review your request and contact you. Service availability and bookings are confirmed separately.", home: "Back to the home page",
  },
  mn: {
    continue: "Мэдээллээ оруулах", step: "Алхам 2 / 2", title: "Таны мэдээлэл", intro: "Үнийн саналаа бид танд хэрхэн хүргэх вэ?",
    name: "Овог нэр", namePh: "Таны нэр", phone: "Утас", phonePh: "9911 2233", email: "И-мэйл (заавал биш)", emailPh: "name@example.com",
    org: "Байгууллага (заавал биш)", orgPh: "Байгууллагын нэр", addons: "Нислэгтээ нэмэх (заавал биш)",
    addon: { catering: "Кейтеринг", transfers: "Хувийн тээвэр", camper: "Явуулын кампер", photography: "Зураг авалт" } as Record<Addon, string>,
    notes: "Бидэнд мэдэгдэх зүйл байна уу? (заавал биш)", notesPh: "Ачаа, тусгай хүсэлт, буух талбайн мэдээлэл",
    notConfirmed: "Энэ нь хүсэлт бөгөөд баталгаажсан захиалга биш.", send: "Хүсэлт илгээх", sending: "Илгээж байна…",
    tripTitle: "Таны аялал", tripType: "Төрөл", oneWay: "Нэг тийш", ret: "Буцах", dates: "Огноо", departure: "Хөөрөх цаг", passengers: "Зорчигчийн тоо", none: "Үгүй",
    addonsLabel: "Нэмэлт", edit: "Аяллаа засах", talk: "Утсаар ярих уу?", chooseRoute: "Чиглэлээ сонгоно уу", noDate: "Огноо сонгоогүй",
    needTrip: "Эхлээд дээрх мөрөөс хаашаа, хэзээ нисэхээ сонгоно уу.", needName: "Нэрээ бичнэ үү.", needPhone: "Утасны дугаараа зөв бичнэ үү (жишээ: 9911 2233).",
    needEmail: "И-мэйл хаягаа зөв бичнэ үү (жишээ: name@example.com).",
    okTitle: "Таны хүсэлтийг хүлээн авлаа", reference: "Дугаар", okBody: "Манай баг хүсэлтийг хянаад тантай холбогдоно. Үйлчилгээний боломж болон захиалгыг тусад нь баталгаажуулна.", home: "Нүүр хуудас руу буцах",
  },
} as const;

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("bookingPage", bookingPageText);
