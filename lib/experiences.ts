import type { Locale } from "@/lib/i18n";
import { registerUiText } from "@/lib/ui-text-registry";

export const experienceCopy = {
  en: {
    express: "Airport Express", lounges: "Lounge", careers: "Careers", company: "Our company",
    expressTitle: "Fly between the airport and the city.",
    expressName: "Airport Helicopter Express Service",
    expressIntro: "A direct helicopter connection between Chinggis Khaan International Airport and Ulaanbaatar. Choose your city landing site; our team will coordinate your transfer.",
    duration: "13–15 minutes", durationLabel: "Indicative flight time", directions: "Airport to city · City to airport",
    airport: "Chinggis Khaan International Airport (ZMCK)",
    toCity: "Airport → City", toAirport: "City → Airport", citySite: "Your city landing site",
    pickup: "The exact airport meeting point will be confirmed by our team.",
    request: "Plan this transfer", flightNote: "Flight time excludes ground transfers. Weather, landing permissions and aircraft availability are confirmed for each request. Pricing will be provided in your written quote.",
    loungeKicker: "A MOMENT BEFORE TAKE-OFF", loungeTitle: "Lounge",
    loungeIntro: "A calm place to pause and prepare for your journey. A dedicated lounge experience is planned for 2027.",
    loungeStatus: "Planned for 2027", concept: "Brand design concept · not an operational facility",
    loungeImages: ["A space to unwind", "Comfort, considered", "Care in the details"],
    loungeNote: "These images come from our visual identity and illustrate the intended experience. Location, facilities and opening date will be announced once confirmed.",
    careerKicker: "CAREERS AT A-JET", careerTitle: "Bring your skills to our team.",
    careerIntro: "As A-JET prepares for its next stage, including a new hangar, we would like to hear from people who bring care, skill and responsibility to aviation.",
    openPositions: "Open positions", noPositions: "New roles will be published here as recruitment opens. In the meantime, you can register your interest for future opportunities.",
    register: "Register your interest", name: "Full name", email: "Email", phone: "Phone (optional)", area: "Area of interest", about: "Your experience (optional)",
    areas: ["Flight crew", "Engineering & maintenance", "Flight operations", "Guest services", "Other"],
    consent: "I agree that A-JET may use the information I provide to contact me about recruitment opportunities.",
    privacy: "Include professional information only. Do not include identity documents, medical information or other sensitive records.",
    submit: "Send interest", sending: "Sending…", sent: "Thank you. Your interest has been recorded for our recruitment team.",
    unavailable: "Online registration will open when our recruitment team is ready. Please check this page for updates.",
    position: "Position", generalInterest: "General interest (no specific role)", cvLabel: "CV (PDF, up to 3 MB, optional)", cvChoose: "Choose file", cvNone: "No file chosen", cvInvalid: "Attach a PDF file under 3 MB, or send without a CV.", jobClosed: "That position is no longer open. Choose another one, or register general interest.",
    applyNow: "Apply for this role", applyBy: "Apply by", more: "Read the full description", jobTypes: { full_time: "Full-time", part_time: "Part-time", contract: "Contract", internship: "Internship" },
    error: "We could not save your information. Please try again later.",
    homeKicker: "More than the flight", homeTitle: "Every part of your journey.",
    homeExpress: "A short flight between the airport and the city. Plan your transfer in either direction.",
    homeLounge: "Discover the lounge experience we are planning for 2027.",
    homeCareers: "Bring your experience to A-JET. Explore future opportunities and register your interest.",
  },
  mn: {
    express: "Нисэх буудлын нислэг", lounges: "Лоунж", careers: "Ажлын байр", company: "Манай компани",
    expressTitle: "Нисэх буудал, хотын хооронд нисдэг тэргээр.",
    expressName: "Нисэх буудал, хотын хоорондох нислэг",
    expressIntro: "Чингис хаан олон улсын нисэх буудал, Улаанбаатар хотын хооронд аль ч чиглэлд нисэх боломжийг лавлана уу. Хот дахь буух талбайгаа сонгон хүсэлт илгээхэд манай баг хуваарь, нислэг үйлдэх боломжийг нягталж хариу өгнө.",
    duration: "13–15 минут", durationLabel: "Нислэгийн жишиг хугацаа", directions: "Нисэх буудал → Хот · Хот → Нисэх буудал",
    airport: "Чингис Хаан олон улсын нисэх буудал (ZMCK)",
    toCity: "Нисэх буудлаас хот руу", toAirport: "Хотоос нисэх буудал руу", citySite: "Хот дахь буух талбай",
    pickup: "Нисэх буудалд хаана, хэдэн цагт уулзахыг манай баг урьдчилан мэдэгдэнэ.",
    request: "Нислэгийн хүсэлт илгээх", flightNote: "Дээрх хугацаанд зөвхөн агаарт нисэх хугацааг тооцсон бөгөөд автомашинаар зорчих хугацаа ороогүй. Хүсэлт бүрд цаг агаарын нөхцөл, буух зөвшөөрөл, нисдэг тэрэгний бэлэн байдлыг нягтална. Үнийн саналыг бичгээр хүргэнэ.",
    loungeKicker: "НИСЛЭГИЙН ӨМНӨХ АМРАЛТ", loungeTitle: "Лоунж",
    loungeIntro: "Түр амсхийж, нислэгтээ тайван бэлтгэх орчин. Зорчигчдод зориулсан тусгай лоунжийг 2027 онд нээхээр төлөвлөж байна.",
    loungeStatus: "2027 онд нээхээр төлөвлөж байна", concept: "Загвар зураг · үйл ажиллагаа эхлээгүй",
    loungeImages: ["Амрах хэсэг", "Суудлын тохижилт", "Дотоод засал"],
    loungeNote: "Эдгээр зурагт нээхээр төлөвлөж буй лоунжийн загварыг харуулсан. Одоо ашиглаж буй байгууламжийн зураг биш. Байршил, үйлчилгээ, нээлтийн тов тодорхой болмогц мэдээлнэ.",
    careerKicker: "A-JET-Д АЖИЛЛАХ", careerTitle: "Мэргэжил, туршлагаараа манай багт нэгдэнэ үү.",
    careerIntro: "A-JET шинэ ангартай болж, үйл ажиллагаагаа өргөжүүлэхээр бэлтгэж байна. Нисэхийн салбарт ажиллах ур чадвартай, хариуцлагатай мэргэжилтнүүдийг цаашид нээгдэх ажлын байранд бүртгүүлэхийг урьж байна.",
    openPositions: "Нээлттэй ажлын байр", noPositions: "Сонгон шалгаруулалт эхлэхэд ажлын байрны зарыг энд нийтэлнэ. Тэр хүртэл та цаашид манайд ажиллах сонирхолтой байгаагаа бүртгүүлж болно.",
    register: "Ажиллах хүсэлтээ бүртгүүлэх", name: "Овог, нэр", email: "И-мэйл", phone: "Утас (заавал биш)", area: "Ажиллахыг хүсэж буй чиглэл", about: "Ажлын туршлага (заавал биш)",
    areas: ["Нислэгийн баг", "Инженер, засвар үйлчилгээ", "Нислэгийн үйл ажиллагаа", "Зорчигчийн үйлчилгээ", "Бусад"],
    consent: "A-JET миний өгсөн мэдээллийг ажлын байрны талаар надтай холбогдох зорилгоор ашиглахыг зөвшөөрч байна.",
    privacy: "Зөвхөн ажил мэргэжлийн мэдээллээ оруулна уу. Иргэний үнэмлэх, эрүүл мэндийн мэдээлэл болон бусад эмзэг мэдээллийг оруулахгүй байхыг анхаарна уу.",
    submit: "Хүсэлт илгээх", sending: "Илгээж байна…", sent: "Баярлалаа. Таны мэдээллийг бүртгэлээ. Танд тохирох ажлын байрны сонгон шалгаруулалт эхэлбэл хүний нөөцийн баг тантай холбогдоно.",
    unavailable: "Цахим бүртгэл хараахан эхлээгүй байна. Бүртгэл эхлэхэд энэ хуудсаар мэдээлнэ.",
    position: "Ажлын байр", generalInterest: "Ерөнхий бүртгэл (ажлын байр сонгохгүй)", cvLabel: "Анкет, CV (PDF, 3 МБ хүртэл, заавал биш)", cvChoose: "Файл сонгох", cvNone: "Файл сонгоогүй", cvInvalid: "3 МБ-аас бага хэмжээтэй PDF файл хавсаргах эсвэл CV-гүй илгээнэ үү.", jobClosed: "Энэ ажлын байрны бүртгэл хаагдсан байна. Өөр ажлын байр сонгох эсвэл ерөнхий бүртгэлд хамрагдана уу.",
    applyNow: "Энэ ажилд өргөдөл гаргах", applyBy: "Өргөдөл авах сүүлийн өдөр", more: "Дэлгэрэнгүй унших", jobTypes: { full_time: "Бүтэн цаг", part_time: "Хагас цаг", contract: "Гэрээт", internship: "Дадлага" },
    error: "Мэдээллийг хадгалж чадсангүй. Дараа дахин оролдоно уу.",
    homeKicker: "A-JET-ИЙН МЭДЭЭЛЭЛ", homeTitle: "Үйлчилгээ, шинэ боломжууд.",
    homeExpress: "Нисэх буудал, хотын хоорондох богино нислэгийг аль ч чиглэлд төлөвлөх боломжтой.",
    homeLounge: "2027 онд нээхээр төлөвлөж буй лоунжтай танилцана уу.",
    homeCareers: "A-JET-д ажиллах боломжуудтай танилцаж, цаашид нээгдэх ажлын байрыг сонирхож буйгаа бүртгүүлнэ үү.",
  },
} as const;

/** A city landing site the airport express offers. */
/** A city landing site. Coordinates are set on the admin Routes screen; the home page's helipad cards show them only when entered. */
/** `photo`: the site's own photo on the home page's Helipads cards (Routes screen); without it a shared home-pad photo is shown. */
export type LandingSite = { id: string; en: string; mn: string; latitude?: number | null; longitude?: number | null; photo?: { key: string; focalX: number; focalY: number } };
/** Sites whose exact pad is not confirmed: the map shows this area (radius in metres) without a pin or directions, until the
 *  coordinates are entered on the Routes screen. */
export const landingAreas: Readonly<Record<string, { lat: number; lng: number; radius: number }>> = {
  "baga-tenger": { lat: 47.8765, lng: 106.964, radius: 800 },
};
/** The built-in sites, used until the Routes screen has its own (and whenever there is no database). */
export const expressSites: readonly LandingSite[] = [
  { id: "bogd-khan", en: "Bogd Khan Heliport (ZMBK)", mn: "Богд хан хэлипорт (ZMBK)", latitude: 47.90056, longitude: 106.91028 },
  { id: "khiimori", en: "Khiimori Helipad", mn: "Хийморь нисдэг тэрэгний буултын талбай", latitude: 47.88648, longitude: 106.87154 },
  { id: "baga-tenger", en: "Baga Tenger Helipad", mn: "Бага тэнгэр нисдэг тэрэгний буултын талбай" },
];

export function expressItinerary(locale: Locale, siteId: string, direction: string, sites: readonly LandingSite[] = expressSites) {
  const site = sites.find((item) => item.id === siteId) ?? sites[0];
  const airport = experienceCopy[locale].airport;
  return direction === "to-airport" ? { from: site[locale], to: airport } : { from: airport, to: site[locale] };
}

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("experiences", experienceCopy);
