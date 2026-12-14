// The quick booking form (components/booking/HeroQuickBook.tsx). Built-in wording; the admin Text screen can change every string here (lib/ui-dictionaries.ts).
import { registerUiText } from "@/lib/ui-text-registry";

export const quickBookText = {
  mn: {
    label: "Нислэгээ төлөвлөх", trip: "Нислэгийн төрөл", domestic: "Дотоодын нислэг", international: "Олон улсын нислэг", call: "Утсаар лавлах",
    from: "Хаанаас", to: "Хаашаа", country: "Улс сонгох", when: "Хэзээ", takeOff: "Хөөрөх цаг", flexible: "Цаг уян хатан", passengers: "Зорчигчийн тоо",
    submit: "Үнийн санал авах", needTo: "Хаашаа нисэхээ сонгоно уу.", same: "Хаашаа нь хаанаасаас өөр байх ёстой.",
    note: "Зөвхөн өдрийн цагаар нисэх хүсэлт авна. Шөнийн нислэг хийхгүй; нислэгийн цагийг A-Jet баталгаажуулна.", map: "Газрын зураг дээр сонгох",
  },
  en: {
    label: "Plan your flight", trip: "Flight type", domestic: "Domestic Flights", international: "International Flights", call: "Call for Inquiries",
    from: "From", to: "To", country: "Choose a country", when: "When", takeOff: "Take-Off", flexible: "Flexible time", passengers: "Passengers",
    submit: "Request a quote", needTo: "Please choose where you are flying to.", same: "The destination must differ from the departure.",
    note: "Daylight flight requests only. Night slots are not available; the operating reason and hours require A-Jet confirmation.", map: "Choose on a Map",
  },
} as const;

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("quickBook", quickBookText);
