// The booking bar (components/home/HeroBooking.tsx). Built-in wording; the admin Text screen can change every string here (lib/ui-dictionaries.ts).
import type { Pax } from "@/components/home/HeroBooking";
import { registerUiText } from "@/lib/ui-text-registry";

export const heroBookingText = {
  en: {
    label: "Plan your flight", oneWay: "One way", ret: "Return", trip: "Trip type", from: "From", to: "To", dates: "Dates", pax: "Passengers",
    choose: "Choose", whereTo: "Where to?", departurePoint: "Departure point", addDates: "Add dates", pickDeparture: "Pick a departure day", pickReturn: "Now pick the return day",
    returnQ: "return?", sameDay: "Same-day return", night: "night", nights: "nights", departure: "departure", request: "Request a quote", swap: "Swap departure and destination",
    flyFrom: "Fly from", flyTo: "Fly to", search: "Place, aimag or soum", base: "Departure base", destinations: "Destinations", otherDest: "Destination", otherDep: "Departure",
    noMatch: "No saved place matches", noMatchTail: "Describe your landing site in the quote request and the team will check it.",
    areas: "Aimags and the capital", back: "All aimags", soums: "soums", districts: "districts", onMap: "Choose on the map", coords: "Coordinates",
    mapName: "Name of the place (optional)", mapNamePh: "For example: Field by the river", mapUse: "Use this point", mapPoint: "Point on the map", cancel: "Cancel",
    needPoint: "Tap the map to choose a point.", mapNote: "A point on the map is not an approved landing site. Our team checks where we can land.",
    chooseDates: "Choose dates", prev: "Previous month", next: "Next month", depart: "Depart", clear: "Clear dates", nextPax: "Next: passengers",
    morning: "Morning", midday: "Midday", afternoon: "Afternoon", passengersBags: "Passengers and baggage", done: "Done", weights: "Final weights are confirmed with your quote.",
    larger: "Larger group? Add a note to your quote request and the team will plan the aircraft.", both: "More than 8 people: your group flies in both of our helicopters (8 seats each).", close: "Close", step: "Step", of: "of",
    adults: "Adults", adultsHint: "Age 12 and over", children: "Children", childrenHint: "Age 2 to 11", infants: "Infants", infantsHint: "Under 2", bags: "Checked bags", bagsHint: "For the whole group",
    passenger: "passenger", passengers: "passengers", adult: "adult", adultsWord: "adults", child: "child", childrenWord: "children", infant: "infant", infantsWord: "infants", bag: "bag", bagsWord: "bags",
    fewer: "One fewer", more: "One more", months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    mon: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], wd: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], wdShort: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"], today: "today",
    extra: (ret: string, slot: string, p: Pax) => `Preferred time: ${slot}.${ret ? ` Return date: ${ret}.` : ""} Adults ${p.adults}, children ${p.children}, infants ${p.infants}, checked bags ${p.bags}.`,
  },
  mn: {
    label: "Нислэгээ төлөвлөх", oneWay: "Нэг тийш", ret: "Буцах", trip: "Нислэгийн төрөл", from: "Хаанаас", to: "Хаашаа", dates: "Огноо", pax: "Зорчигчийн тоо",
    choose: "Сонгох", whereTo: "Хаашаа нисэх вэ?", departurePoint: "Хөөрөх цэг", addDates: "Огноо нэмэх", pickDeparture: "Нисэх өдрөө сонгоно уу", pickReturn: "Одоо буцах өдрөө сонгоно уу",
    returnQ: "буцах?", sameDay: "Тэр өдөртөө буцна", night: "шөнө", nights: "шөнө", departure: "хөөрөлт", request: "Үнийн санал авах", swap: "Хаанаас, хаашаа солих",
    flyFrom: "Хаанаас нисэх", flyTo: "Хаашаа нисэх", search: "Газар, аймаг, сум", base: "Хөөрөх бааз", destinations: "Очих газрууд", otherDest: "Очих газар", otherDep: "Хөөрөх газар",
    noMatch: "Хадгалсан газар олдсонгүй:", noMatchTail: "Буух талбайгаа хүсэлтдээ тайлбарлавал манай баг шалгана.",
    areas: "Аймаг, нийслэл", back: "Бүх аймаг", soums: "сум", districts: "дүүрэг", onMap: "Газрын зураг дээрээс сонгох", coords: "Координат",
    mapName: "Байршлын нэр (заавал биш)", mapNamePh: "Жишээ: Голын эрэг дээрх талбай", mapUse: "Энэ цэгийг сонгох", mapPoint: "Газрын зураг дээрх цэг", cancel: "Болих",
    needPoint: "Газрын зураг дээр цэгээ сонгоно уу.", mapNote: "Сонгосон цэг нь баталгаажсан буух талбай биш. Буух боломжийг манай баг шалгана.",
    chooseDates: "Огноо сонгох", prev: "Өмнөх сар", next: "Дараагийн сар", depart: "Хөөрөх", clear: "Огноо арилгах", nextPax: "Дараах: зорчигч",
    morning: "Өглөө", midday: "Үд дунд", afternoon: "Үдээс хойш", passengersBags: "Зорчигч ба ачаа", done: "Болсон", weights: "Эцсийн жинг үнийн саналаар баталгаажуулна.",
    larger: "Том бүлэг үү? Хүсэлтдээ тэмдэглэл нэмбэл манай баг нисдэг тэргийг төлөвлөнө.", both: "8-аас олон хүн: та манай хоёр нисдэг тэргээр хоёуланг нь ашиглан нисэнэ (тус бүр 8 суудалтай).", close: "Хаах", step: "Алхам", of: "/",
    adults: "Насанд хүрэгч", adultsHint: "12 ба түүнээс дээш нас", children: "Хүүхэд", childrenHint: "2–11 нас", infants: "Нярай", infantsHint: "2-оос доош нас", bags: "Ачаа", bagsHint: "Бүх бүлгийн",
    passenger: "зорчигч", passengers: "зорчигч", adult: "насанд хүрэгч", adultsWord: "насанд хүрэгч", child: "хүүхэд", childrenWord: "хүүхэд", infant: "нярай", infantsWord: "нярай", bag: "ачаа", bagsWord: "ачаа",
    fewer: "Нэгээр цөөлөх", more: "Нэгээр нэмэх", months: ["1-р сар", "2-р сар", "3-р сар", "4-р сар", "5-р сар", "6-р сар", "7-р сар", "8-р сар", "9-р сар", "10-р сар", "11-р сар", "12-р сар"],
    mon: ["1 сар", "2 сар", "3 сар", "4 сар", "5 сар", "6 сар", "7 сар", "8 сар", "9 сар", "10 сар", "11 сар", "12 сар"], wd: ["Ня", "Да", "Мя", "Лх", "Пү", "Ба", "Бя"], wdShort: ["Да", "Мя", "Лх", "Пү", "Ба", "Бя", "Ня"], today: "өнөөдөр",
    extra: (ret: string, slot: string, p: Pax) => `Хүссэн цаг: ${slot}.${ret ? ` Буцах өдөр: ${ret}.` : ""} Насанд хүрэгч ${p.adults}, хүүхэд ${p.children}, нярай ${p.infants}, ачаа ${p.bags}.`,
  },
} as const;

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("heroBooking", heroBookingText);
