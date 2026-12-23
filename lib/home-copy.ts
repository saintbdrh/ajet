// Built-in wording of the December 2026 design (the eight SVG frames "Home", "Services", "Plan Your Journey", "Blog", "About us").
// Wording an editor changes on the admin Text screen comes from getSiteText (cms.*); these are the words around it.
import type { Locale, TextLocale } from "@/lib/i18n";
import { registerUiText } from "@/lib/ui-text-registry";
import { withZh } from "@/lib/zh";

export const homeCopy = withZh({
  mn: {
    aircraftIntro: "Олон зориулалттай, хоёр хөдөлгүүрт нисдэг тэргээр хувийн нислэг хийж, тав тухтай аялах боломжтой.",
    aircraftBook: "Энэ нисдэг тэргийг захиалах", aircraftLabel: "Нисдэг тэрэг", prev: "Өмнөх", next: "Дараах",
    passengers: "зорчигч", engines: "Хос турбинтай",
    specSeats: "8 зорчигч", specCruise: "240 км/ц", specRange: "600 км",
    destinationsTitle: "Түгээмэл чиглэлүүд", discover: "Дэлгэрэнгүй үзэх",
    destinationLabel: "Очих газар", loungeLink: "Лоунжтой танилцах",
    servicesIntro: "Ажил хэрэг, аялал, эмнэлгийн тээвэр. Нислэг бүрийг таны хэрэгцээнд нийцүүлнэ.",
    directions: "Чиглэл харах",
    combinedCapacity: "зорчигч · багтаамж", helicopterCount: "Airbus EC145 нисдэг тэрэг", enginesPerHelicopter: "хөдөлгүүр / нисдэг тэрэг",
    aircraftPostTitle: "Airbus EC145 нисдэг тэрэг", aircraftPhotoAlt: "Манай EC145 нисдэг тэрэг",
    // The big title of the home page's aircraft band, the word the client chose in both languages (23 December 2026).
    fleetName: "Fleet",
    transferVanAlt: "A-JET-ийн тэмдэгтэй хар Mercedes-Benz Sprinter",
  },
  en: {
    aircraftIntro: "Discover the freedom of private helicopter travel, with a twin-engine aircraft designed for a range of missions.",
    aircraftBook: "Book this aircraft", aircraftLabel: "Aircraft", prev: "Previous", next: "Next",
    passengers: "passengers", engines: "Twin turbine",
    specSeats: "8 passengers", specCruise: "240 km/h", specRange: "600 km",
    destinationsTitle: "Popular destinations", discover: "Discover more",
    destinationLabel: "Destination", loungeLink: "Discover the lounge",
    servicesIntro: "Business, leisure and medical flights, each arranged around your needs.",
    directions: "Directions",
    combinedCapacity: "passengers · capacity", helicopterCount: "Airbus EC145 helicopters", enginesPerHelicopter: "engines per helicopter",
    aircraftPostTitle: "The Airbus EC145", aircraftPhotoAlt: "Our Airbus EC145 helicopter",
    fleetName: "Fleet",
    transferVanAlt: "The black Mercedes-Benz Sprinter in A-JET livery",
  },
} satisfies Record<TextLocale, Record<string, string>>);

/** The services page (/services). */
export const servicesPageCopy = withZh({
  mn: {
    title: "Түгээмэл захиалдаг нислэгүүд",
    intro: "Ажил хэргийн болон аяллын нислэг, эмнэлгийн тээврийг таны хэрэгцээнд нийцүүлэн зохион байгуулна.",
    discover: "Дэлгэрэнгүй", onRequest: "Хүсэлтээр", priceOnRequest: "Үнэ хүсэлтээр",
    additionalTitle: "Нэмэлт үйлчилгээ",
    additional: [
      { id: "catering", title: "Хоол, ундаа", body: "Таны сонголтоор шинэхэн бэлтгэсэн хоол, хөнгөн зууш, ундаа." },
      { id: "photography", title: "Гэрэл зураг", body: "March Nine багийн мэргэжлийн зураг авалт, хөөрөхийн өмнө болон газардсаны дараа." },
      { id: "camper", title: "Зөөврийн гал тогоо", body: "Очих газарт тань, задгай агаарт Apollo рестораны хувийн зоог." },
    ],
    medicalTitle: "Эмнэлгийн болон яаралтай тээвэр",
    medicalIntro: "Мэргэжлийн эмнэлгийн байгууллагуудтай хамтран зохион байгуулна.",
    sendRequest: "Хүсэлт илгээх",
    partners: { sos: "Эмнэлгийн яаралтай тусламж, өвчтөнийг шуурхай тээвэрлэх.", intermed: "Өвчтөн шилжүүлэх, эмнэлгийн нарийн мэргэжлийн тусламж." },
    duration: "Хугацаа", cta: "Үнийн санал авах",
    airportNotice: ["Нисэх буудлаас тосох, нисэх буудалд хүргэх нислэгийг дор хаяж ", "3 цагийн", " өмнө захиална."],
    emergencyNotice: ["Яаралтай болон түргэн тусламжийн нислэгийг дор хаяж ", "30 минутын", " өмнө захиална."],
  },
  en: {
    title: "Popular flight services",
    intro: "From business travel and scenic flights to medical transport, we arrange each journey around your needs.",
    discover: "Discover More", onRequest: "On Request", priceOnRequest: "Price on Request",
    additionalTitle: "Additional services",
    additional: [
      { id: "catering", title: "Catering", body: "Freshly prepared meals, light refreshments and drinks, to your preference." },
      { id: "photography", title: "Photography", body: "Professional photography by March Nine, before take-off and after landing." },
      { id: "camper", title: "Mobile Camper Kitchen", body: "Private outdoor dining by The Apollo Restaurant, at your destination." },
    ],
    medicalTitle: "Medical & Urgent Transport",
    medicalIntro: "Arranged together with professional medical partners.",
    sendRequest: "Send Request",
    partners: { sos: "Emergency medical support and rapid patient transport.", intermed: "Coordinated patient transfers and specialised medical care." },
    duration: "Duration", cta: "Request a quote",
    airportNotice: ["Airport transfer services require at least ", "3 hours'", " advance notice."],
    emergencyNotice: ["Emergency and ambulance services should be requested at least ", "30 minutes", " in advance."],
  },
} as const);

/** The journey planner page (/estimate): the line under its title. */
export const planCopy = withZh({
  mn: { intro: "Очих газраа сонгож, үнийн санал авна уу." },
  en: { intro: "Choose your destination and request a quote." },
} satisfies Record<TextLocale, Record<string, string>>);

/** The home page's News and Partners panels and their pop-ups. */
export const blogPageCopy = withZh({
  mn: { discover: "Дэлгэрэнгүй", empty: "Одоогоор нийтлэл байхгүй. Удахгүй нэмэгдэнэ.", close: "Хаах" },
  en: { discover: "Discover more", empty: "No posts yet. They are coming soon.", close: "Close" },
} satisfies Record<TextLocale, Record<string, string>>);

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("home", homeCopy);
registerUiText("servicesPage", servicesPageCopy);
registerUiText("plan", planCopy);
registerUiText("blogPage", blogPageCopy);
