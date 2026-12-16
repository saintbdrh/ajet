// The quick booking form (components/booking/HeroQuickBook.tsx). Built-in wording; the admin Text screen can change every string here (lib/ui-dictionaries.ts).
import { registerUiText } from "@/lib/ui-text-registry";

export const quickBookText = {
  mn: {
    label: "Нислэгээ төлөвлөх", trip: "Нислэгийн төрөл", domestic: "Дотоодын нислэг", international: "Олон улсын нислэг", call: "Утсаар лавлах",
    from: "Хаанаас", to: "Хаашаа", country: "Улсаа сонгох", when: "Огноо", takeOff: "Цаг", flexible: "Цаг уян хатан", passengers: "Зорчигчийн тоо", paxTitle: "Зорчигч", paxMax: "Дээд тал нь {max} зорчигч",
    submit: "Үнийн санал авах", needTo: "Очих газраа сонгоно уу.", same: "Очих газар хөөрөх цэгээс өөр байх ёстой.",
    note: "Өдрийн нислэгийн хүсэлт авна. Манай баг нисэх цагийг баталгаажуулна.", map: "Газрын зураг дээрээс сонгох",
  },
  en: {
    label: "Plan your flight", trip: "Flight type", domestic: "Domestic Flights", international: "International Flights", call: "Call for Inquiries",
    from: "From", to: "To", country: "Choose a country", when: "Date", takeOff: "Time", flexible: "Flexible time", passengers: "Passengers", paxTitle: "Passengers", paxMax: "Maximum {max} passengers",
    submit: "Request a quote", needTo: "Choose a destination.", same: "Your destination must differ from your departure.",
    note: "Flights operate in daylight. Our team will confirm the departure time.", map: "Choose on a map",
  },
} as const;

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("quickBook", quickBookText);
