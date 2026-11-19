import type { Locale } from "@/lib/i18n";

export type PlannerPoint = { id: string; name: string; lat: number; lng: number };
/** A place the planner offers by name, with coordinates. */
export type RefPlace = { id: string; mn: string; en: string; lat: number; lng: number };
/** The built-in places, used until the Routes screen has its own (and whenever there is no database). */
export const referencePlaces: RefPlace[] = [
  { id: "ub", mn: "Улаанбаатар", en: "Ulaanbaatar", lat: 47.92, lng: 106.92 },
  { id: "terelj", mn: "Тэрэлж", en: "Terelj", lat: 47.95, lng: 107.45 },
  { id: "khuvsgul", mn: "Хөвсгөл", en: "Khuvsgul", lat: 50.45, lng: 100.16 },
  { id: "gobi", mn: "Говь", en: "Gobi", lat: 43.57, lng: 104.42 },
];

/** Places offered by the planner and the home quote bar: reference places plus verified, published destinations. */
export function plannerPlaces(
  locale: Locale,
  destinations: { id: string; name: Record<Locale, string>; lat: number; lng: number; placeholder?: boolean; coordinatesVerified?: boolean }[],
  /** The reference places to start from: those edited on the Routes screen (see getReferencePlaces), else the built-in ones. */
  base: readonly RefPlace[] = referencePlaces,
): PlannerPoint[] {
  const places: PlannerPoint[] = base.map((p) => ({ id: p.id, name: p[locale], lat: p.lat, lng: p.lng }));
  for (const p of destinations.filter((item) => !item.placeholder && item.coordinatesVerified)) {
    const point = { id: p.id, name: p.name[locale], lat: p.lat, lng: p.lng };
    const index = places.findIndex((item) => item.id === p.id);
    if (index === -1) places.push(point); else places[index] = point;
  }
  return places;
}

/** Great-circle distance. This is geographical distance, never an operational route. */
export function distanceKm(a: Pick<PlannerPoint, "lat" | "lng">, b: Pick<PlannerPoint, "lat" | "lng">): number {
  const rad = (v: number) => v * Math.PI / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.max(0, Math.min(1, h))));
}
export function validCoordinates(lat: number, lng: number) {
  return Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

/**
 * Query values describe an enquiry only; they never authorize or price a flight.
 *
 * The route is required (two names and valid, different coordinates); anything else that is off is repaired
 * instead of throwing the whole journey away: passengers are rounded into 1..seats, waiting time into 0..168
 * hours, and a bad date is dropped. The planner shows the repaired values, so nothing is hidden.
 */
export function plannerEnquiry(query: Record<string, string | string[] | undefined>, locale: Locale, aircraft: { name: string; seats?: number }[]) {
  const value = (key: string) => typeof query[key] === "string" ? query[key] as string : "";
  if (value("planner") !== "1") return undefined;
  const from = value("from").replace(/[\u0000-\u001f]/g, "").trim();
  const to = value("to").replace(/[\u0000-\u001f]/g, "").trim();
  const coordinateKeys = ["fromLat", "fromLng", "toLat", "toLng"];
  if (coordinateKeys.some((key) => !value(key).trim())) return undefined;
  const [fromLat, fromLng, toLat, toLng] = coordinateKeys.map((key) => Number(value(key)));
  const selected = aircraft.find((a) => a.name === value("aircraft"));
  const maxPax = Math.min(selected?.seats ?? 8, 20);
  const rawPax = value("pax").trim() === "" ? NaN : Number(value("pax"));
  const pax = Number.isFinite(rawPax) ? Math.min(Math.max(Math.round(rawPax), 1), maxPax) : Math.min(4, maxPax);
  const rawWaiting = value("waiting").trim() === "" ? NaN : Number(value("waiting"));
  const waiting = Number.isFinite(rawWaiting) ? Math.min(Math.max(rawWaiting, 0), 168) : 0;
  if (from.length < 2 || to.length < 2 || from.length > 100 || to.length > 100 || !validCoordinates(fromLat, fromLng) || !validCoordinates(toLat, toLng)) return undefined;
  const distance = distanceKm({ lat: fromLat, lng: fromLng }, { lat: toLat, lng: toLng });
  if (distance < .1) return undefined;
  const rawDate = value("date");
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) && !Number.isNaN(Date.parse(`${rawDate}T00:00:00Z`)) && new Date(`${rawDate}T00:00:00Z`).toISOString().slice(0, 10) === rawDate;
  const coordinates = `${fromLat.toFixed(5)}, ${fromLng.toFixed(5)} → ${toLat.toFixed(5)}, ${toLng.toFixed(5)}`;
  const notes = locale === "mn"
    ? `Аялал төлөвлөгч: ${coordinates}. Нэг талын шулуун зай ${distance.toFixed(1)} км. Очих газарт ${waiting} цаг байна.${selected ? ` Нисдэг тэрэг: ${selected.name}.` : ""} Нисэх хугацаа, түлш болон буух цэгийг баг шалгана.`
    : `Route planner: ${coordinates}. Direct one-way distance ${distance.toFixed(1)} km. Planned time at destination ${waiting} hours.${selected ? ` Aircraft preference: ${selected.name}.` : ""} Flight time, fuel and landing sites require team review.`;
  return { from, to, notes, pax: String(pax), waiting: String(waiting), roundTrip: value("roundTrip") === "true", date: validDate ? rawDate : "", aircraft: selected?.name ?? "" };
}

export const plannerCopy = {
  en: {
    kicker: "ROUTE PLANNER", title: "Plan your helicopter route.",
    intro: "Choose your departure and destination, check the direct distance and add your travel details. Send the plan to our team for review and a written quote.",
    map: "Explore your route", mapLabel: "Interactive route map. Use the coordinate fields as an alternative to the map.",
    mapHint: "Choose which point to place, then tap the map. Scroll to move the page; use + and − to zoom the map.",
    from: "Departure", to: "Destination", swap: "Reverse route", choose: "Choose a place", custom: "Custom map point", customFrom: "Selected departure", customTo: "Selected destination",
    coordinateTitle: "Set precise coordinates", lat: "Latitude", lng: "Longitude", apply: "Apply coordinates", invalid: "Enter latitude from −90 to 90 and longitude from −180 to 180.",
    reference: "Place names mark general areas, not approved landing sites. Set the exact point on the map or enter coordinates.",
    details: "Your flight preferences", oneWay: "One way", return: "Return journey", passengers: "Passengers", date: "Preferred date (optional)", waiting: "Time at destination (hours)",
    aircraft: "Aircraft preference", upTo: "Up to", people: "passengers", aircraftNote: "Passenger and baggage capacity, aircraft availability and landing sites are confirmed for your request.",
    summary: "Your journey at a glance", direct: "Direct distance · one way", total: "Direct distance · total", km: "km", distanceNote: "Distances connect the selected points in a straight line. The flown route may be longer.",
    duration: "Flight time & fuel stops", reviewed: "Planned by our flight team", durationNote: "Our team checks the route, weather, load, fuel and landing permissions before confirming your itinerary.",
    price: "A proposal tailored to your journey", priceNote: "Send your plans for a private written quotation, including flight time and any waiting arrangements.",
    request: "Continue with this journey", same: "Select two different points to plan a journey.", pending: "Select your destination to begin.",
    note: "This tool helps you describe a journey. It does not confirm flight availability, landing permission or a booking.",
    mapError: "The map background could not load. You can still choose places or enter coordinates below.", loading: "Loading your map…", hours: "hours", waitingNote: "Share your planned time on the ground. Waiting terms are agreed in your quotation.",
    reset: "Reset journey", saved: "Coordinates applied.", point: "Place on map", small: "A-JET · Route planner",
  },
  mn: {
    kicker: "ЧИГЛЭЛ ТӨЛӨВЛӨХ", title: "Нислэгийн чиглэлээ сонгоорой.",
    intro: "Хөөрөх, очих газраа сонгож хоёр цэгийн хоорондох зайг хараарай. Аяллын мэдээллээ нэмж илгээхэд манай баг чиглэлийг хянаж, үнийн санал өгнө.",
    map: "Чиглэлээ сонгох", mapLabel: "Аяллын чиглэл сонгох газрын зураг. Газрын зургийн оронд координатын талбаруудыг ашиглаж болно.",
    mapHint: "Тэмдэглэх цэгээ сонгоод газрын зураг дээр дарна уу. Газрын зургийг +, − товчоор томруулж, жижигрүүлнэ.",
    from: "Хаанаас", to: "Хаашаа", swap: "Чиглэл солих", choose: "Байршил сонгох", custom: "Газрын зураг дээрх цэг", customFrom: "Сонгосон эхлэх цэг", customTo: "Сонгосон очих цэг",
    coordinateTitle: "Координатаар оруулах", lat: "Өргөрөг", lng: "Уртраг", apply: "Координат оруулах", invalid: "Өргөргийг −90–90, уртрагыг −180–180 хооронд оруулна уу.",
    reference: "Жагсаалтын цэгүүд нь тухайн газрын ерөнхий байршил бөгөөд зөвшөөрөгдсөн буух талбай биш. Газрын зураг эсвэл координатаар хүссэн цэгээ нарийвчлан сонгоорой.",
    details: "Аяллын мэдээлэл", oneWay: "Нэг талдаа", return: "Хоёр талдаа", passengers: "Зорчигчийн тоо", date: "Явах өдөр (заавал биш)", waiting: "Очих газарт саатах хугацаа (цаг)",
    aircraft: "Нисдэг тэрэгний сонголт", upTo: "", people: "хүртэл зорчигч", aircraftNote: "Зорчигч, тээшний багтаамж, нисдэг тэрэг болон буух талбайн боломжийг хүсэлт бүрээр баталгаажуулна.",
    summary: "Таны аяллын тойм", direct: "Шулуун зай · нэг талдаа", total: "Шулуун зай · нийт", km: "км", distanceNote: "Сонгосон хоёр цэгийн хоорондох шулуун зайг харуулж байна. Бодит нислэгийн зам урт байж болно.",
    duration: "Нисэх хугацаа, түлш цэнэглэх зогсоол", reviewed: "Нислэгийн баг тооцоолно", durationNote: "Манай баг чиглэл, цаг агаар, ачаалал, түлш болон буух зөвшөөрлийг шалгасны дараа нислэгийг баталгаажуулна.",
    price: "Үнийн санал авах", priceNote: "Чиглэл, аяллын мэдээллээ илгээгээрэй. Нисэх хугацаа, хүлээлгийн төлбөр болон бусад нөхцөлийг үнийн саналд тусгана.",
    request: "Энэ чиглэлээр хүсэлт илгээх", same: "Хөөрөх болон очих газар өөр байх ёстой.", pending: "Очих газраа сонгож эхэлнэ үү.",
    note: "Энэ хэсэг нь аяллын хүсэлтээ бэлтгэхэд тусална. Нислэгийн боломж, буух зөвшөөрөл болон захиалга баталгаажсан гэсэн үг биш.",
    mapError: "Газрын зураг ачаалагдсангүй. Жагсаалтаас байршил сонгох эсвэл координат оруулж үргэлжлүүлээрэй.", loading: "Газрын зургийг ачаалж байна…", hours: "цаг", waitingNote: "Очих газарт хэдэн цаг саатахаа оруулна уу. Нисдэг тэрэг хүлээх нөхцөл, төлбөрийг үнийн саналд тусгана.",
    reset: "Шинээр төлөвлөх", saved: "Координатыг орууллаа.", point: "Зураг дээр тэмдэглэх", small: "A-JET · Аялал төлөвлөлт",
  },
} satisfies Record<Locale, Record<string, string>>;
