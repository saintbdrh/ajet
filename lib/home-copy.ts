// Built-in wording of the December 2026 design (the eight SVG frames "Home", "Services", "Plan Your Journey", "Blog", "About us").
// Wording an editor changes on the admin Text screen comes from getSiteText (cms.*); these are the words around it.
import type { Locale } from "@/lib/i18n";
import { registerUiText } from "@/lib/ui-text-registry";

export const homeCopy = {
  mn: {
    aircraftIntro: "Хоёр хөдөлгүүрт нисдэг тэргээр тав тухтай, хувийн нислэг үйлдээрэй.",
    aircraftBook: "Энэ нисдэг тэргийг захиалах", aircraftLabel: "Нисдэг тэрэг", prev: "Өмнөх", next: "Дараах",
    passengers: "зорчигч", engines: "Хоёр хөдөлгүүртэй",
    destinationsTitle: "Түгээмэл нислэгийн чиглэлүүд", discover: "Дэлгэрэнгүй үзэх",
    destinationLabel: "Чиглэл", loungeLink: "Лоунжтой танилцах",
    servicesIntro: "Ажил хэргийн болон аяллын нислэг, эмнэлгийн тээврийг таны хэрэгцээнд нийцүүлэн зохион байгуулна.",
    directions: "Чиглэл харах",
    combinedCapacity: "зорчигч · нийт багтаамж", helicopterCount: "Airbus EC145 нисдэг тэрэг", enginesPerHelicopter: "хөдөлгүүр / нисдэг тэрэг",
    aircraftPostTitle: "Airbus EC145 нисдэг тэрэг", aircraftPhotoAlt: "Манай EC145 нисдэг тэрэг",
  },
  en: {
    aircraftIntro: "Discover the freedom of private helicopter travel, with a twin-engine aircraft designed for a range of missions.",
    aircraftBook: "Book this aircraft", aircraftLabel: "Aircraft", prev: "Previous", next: "Next",
    passengers: "passengers", engines: "Twin-engine",
    destinationsTitle: "Popular destinations", discover: "Discover more",
    destinationLabel: "Destination", loungeLink: "Discover the lounge",
    servicesIntro: "From business travel and scenic flights to medical transport, we arrange each journey around your needs.",
    directions: "Directions",
    combinedCapacity: "passengers · combined capacity", helicopterCount: "Airbus EC145 helicopters", enginesPerHelicopter: "engines per helicopter",
    aircraftPostTitle: "The Airbus EC145", aircraftPhotoAlt: "Our Airbus EC145 helicopter",
  },
} satisfies Record<Locale, Record<string, string>>;

/** The services page (/services). */
export const servicesPageCopy = {
  mn: {
    title: "Таныг нисгэх зургаан арга.",
    intro: "Ажил хэргийн болон аяллын нислэг, эмнэлгийн тээврийг таны хэрэгцээнд нийцүүлэн зохион байгуулна.",
    discover: "Дэлгэрэнгүй", onRequest: "Хүсэлтээр", priceOnRequest: "Үнэ хүсэлтээр",
    additionalTitle: "Нэмэлт үйлчилгээ",
    additional: [
      { id: "catering", title: "Хоол, ундаа", body: "Нислэгийн турш таны хүссэнээр бэлтгэсэн шинэхэн хоол, хөнгөн зууш, ундаа." },
      { id: "photography", title: "Гэрэл зураг", body: "March Nine багийн мэргэжлийн зураг авалт. Хөөрөхийн өмнө болон буусны дараа нисдэг тэрэгтэй тань зургийг авна." },
      { id: "transfers", title: "Хувийн тээвэр", body: "Гэр, оффис эсвэл таны сонгосон газраас буух талбай хүртэл хүргэж, нислэгийн дараа буцаан хүргэнэ." },
      { id: "camper", title: "Зөөврийн гал тогоо", body: "Apollo рестораны зөөврийн гал тогоо очих газарт тань гадаа хувийн зоог бэлтгэнэ." },
    ],
    medicalTitle: "Эмнэлгийн болон яаралтай тээвэр",
    medicalIntro: "Эмнэлгийн тусламж, яаралтай тээврийг найдвартай, шуурхай, мэргэжлийн түвшинд зохион байгуулна.",
    sendRequest: "Хүсэлт илгээх",
    partners: { sos: "Эмнэлгийн яаралтай тусламж, өвчтөнийг шуурхай тээвэрлэх.", intermed: "Өвчтөн шилжүүлэх, эмнэлгийн нарийн мэргэжлийн тусламж." },
    duration: "Хугацаа", cta: "Үнийн санал авах",
    airportNotice: ["Нисэх буудлын нислэгийг дор хаяж ", "3 цагийн", " өмнө захиална."],
    emergencyNotice: ["Яаралтай болон түргэн тусламжийн нислэгийг дор хаяж ", "30 минутын", " өмнө захиална."],
  },
  en: {
    title: "Six ways we take you flying.",
    intro: "From business travel and scenic flights to medical transport, we arrange each journey around your needs.",
    discover: "Discover More", onRequest: "On Request", priceOnRequest: "Price on Request",
    additionalTitle: "Additional services",
    additional: [
      { id: "catering", title: "Catering", body: "Freshly prepared meals, light refreshments and beverages tailored to your preferences throughout your flight." },
      { id: "photography", title: "Photography", body: "Professional photography by the March Nine team, at the helicopter before take-off and after landing." },
      { id: "transfers", title: "Private Transfer", body: "Pick-up and drop-off from home, office or your chosen location to the helipad, and a return transfer after the flight." },
      { id: "camper", title: "Mobile Camper", body: "Private outdoor dining from The Apollo Restaurant's mobile camper, bringing fine cuisine to your destination." },
    ],
    medicalTitle: "Medical & Urgent Transport",
    medicalIntro: "Coordinated medical assistance and emergency transport for safe, timely, and professional care.",
    sendRequest: "Send Request",
    partners: { sos: "Emergency medical support and rapid patient transport.", intermed: "Coordinated patient transfers and specialised medical care." },
    duration: "Duration", cta: "Request a quote",
    airportNotice: ["Airport transfer services require at least ", "3 hours'", " advance notice."],
    emergencyNotice: ["Emergency and ambulance services should be requested at least ", "30 minutes", " in advance."],
  },
} as const;

/** The journey planner page (/estimate): the line under its title. */
export const planCopy = {
  mn: { intro: "Нислэгээ төлөвлөж, чиглэлүүдтэй танилцаад, аялалдаа тохирсон үнийн санал аваарай." },
  en: { intro: "Plan your private flight, explore destinations and request a tailored quote." },
} satisfies Record<Locale, Record<string, string>>;

/** The blog pages (/blog and /blog/<id>). */
export const blogPageCopy = {
  mn: { discover: "Дэлгэрэнгүй", empty: "Одоогоор нийтлэл алга. Удахгүй нэмэгдэнэ.", readFull: "Бүтнээр нь унших", close: "Хаах" },
  en: { discover: "Discover more", empty: "No posts yet. They are coming soon.", readFull: "Read the full post", close: "Close" },
} satisfies Record<Locale, Record<string, string>>;

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("home", homeCopy);
registerUiText("servicesPage", servicesPageCopy);
registerUiText("plan", planCopy);
registerUiText("blogPage", blogPageCopy);
