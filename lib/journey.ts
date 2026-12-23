import type { Locale } from "@/lib/i18n";
import { registerUiText } from "@/lib/ui-text-registry";
import { withZh } from "@/lib/zh";
import { loc } from "@/lib/zh";

export const serviceIds = ["charter", "catering", "photography"] as const;
export type ServiceId = (typeof serviceIds)[number];
export const extraIds = ["catering", "photography", "transfers", "camper", "vehicle"] as const;
export type ExtraId = (typeof extraIds)[number];
/** Request types: the three public services plus vehicle rental (request form, API, admin). */
export const requestServiceIds = [...serviceIds, "vehicle"] as const;
export type RequestServiceId = (typeof requestServiceIds)[number];
export const isRequestServiceId = (value: unknown): value is RequestServiceId => requestServiceIds.some((id) => id === value);
export const vehicleRentalName = { en: "Vehicle rental", mn: "Автомашин түрээс" } as const;

export const journeyCopy = withZh({
  en: {
    kicker: "A-JET SERVICES", title: "Flights and the services to go with them.",
    intro: "Book a private helicopter flight and ask us about catering, photography and ground transfers. We will confirm the available services and costs for your trip.",
    request: "Request this service", all: "Explore our services", serviceLabel: "Main service", extrasLabel: "Complete your journey", extrasNote: "Optional requests. Our team confirms availability and quotes each service separately.",
    services: [
      { id: "charter", index: "01", name: "Helicopter charter", body: "Private helicopter flights for business trips, scenic travel and special occasions. Send us your route, dates and passenger numbers for a tailored quote.", detail: "Travel with your group aboard the EC145. Tell us your departure point, destination, luggage requirements and any onward travel plans. We will review aircraft availability, landing sites and refuelling needs before confirming the flight.", image: "/img/ajet/ec145-rooftop.webp", alt: "A-JET EC145 helicopter on a rooftop helipad" },
      { id: "catering", index: "02", name: "Catering", body: "Arrange food and refreshments for your trip or event through our catering service. Discuss your menu, guest numbers and preferred service with our team.", detail: "Let us know where and when you need catering, how many guests are attending and any dietary requirements. We will confirm the menu, service arrangements and availability.", image: "/img/ajet/ec145-cabin.webp", alt: "The passenger cabin of the A-JET EC145" },
      { id: "photography", index: "03", name: "Photography & video", body: "Arrange photography or video for a flight, celebration or dedicated project. Tell us what you would like to capture and how you plan to use the images.", detail: "Send us your brief, locations, dates and required photographs or footage. We will agree the crew, equipment, schedule and permissions in advance. Specialist aerial work and camera installations require a separate operational review.", image: "/img/places/orkhon-valley.webp", alt: "The Orkhon River winding through its valley" },
    ],
    catering: "Catering", photography: "Photography by March Nine", transfers: "Private Transfer", camper: "Mobile camper by The Apollo Restaurant", vehicle: "Vehicle rental",
    cabinKicker: "Inside the EC145", cabinTitle: "Space for your people. Care in every detail.",
    cabinIntro: "An Airbus EC145 cabin for up to eight passengers. Room to share the journey, with arrangements shaped around your group.",
    seats: "Up to 8", seatsLabel: "Passenger places", engines: "2", enginesLabel: "Engines", cabinNote: "Passenger capacity and baggage allowance are confirmed for the aircraft configuration, route and conditions of your flight.",
    care: [
      { title: "A considered welcome", body: "A clear meeting plan and a personal briefing before you board." },
      { title: "Comfort, considered", body: "Share your seating, headset, luggage and accessibility needs before the journey." },
      { title: "Privacy, respected", body: "Your itinerary and any photography arrangements are agreed around your preferences." },
    ],
    transferKicker: "GROUND TRANSFERS", transferTitle: "From your flight to your next destination.",
    transferBody: "Ask A-JET to coordinate the ground legs of your itinerary, including airport arrivals and onward transfers. A dedicated service with two A-JET branded vehicles is being developed; availability is confirmed with your request.",
    transferStatus: "Ground transfers · on request", transferAction: "Discuss ground arrangements",
    requestsTitle: "Tell us when you would like to travel.", requestsBody: "You can send a request online at any time. Actual flight availability depends on the operating schedule, crew, maintenance and weather; a request is not a confirmed booking.",
    missionsTitle: "For a visit, an occasion or an important mission.", missions: [
      { title: "Discover Mongolia", body: "Private travel for international visitors, with the flight and supporting services coordinated around the itinerary." },
      { title: "Business & private travel", body: "A schedule built around meetings, remote destinations and time with the people who matter." },
      { title: "Search & rescue support", body: "A-JET participates in search and rescue work. Specialist requests are reviewed with the appropriate operational teams; this website is not an emergency dispatch service." },
    ],
    pricingTitle: "Get a quote for your plans.", pricingBody: "Send your route, dates and service requirements. Our team will review availability and provide a written quote with prices and booking terms.",
    faq: [
      ["Can I arrange more than a flight?", "Yes. Add catering, photography or video to your flight request. Availability and scope are confirmed separately."],
      ["How many passengers can travel?", "Up to eight. The final number and baggage allowance depend on cabin configuration, route, load and operating conditions."],
      ["Can I enquire during winter?", "Yes, at any time. Winter maintenance, crew training, weather and the seasonal schedule may affect availability, so our team will confirm your dates."],
      ["Does an online request confirm my flight?", "No. We review your request and send availability, service details and a written quote. Your booking is then confirmed separately."],
    ],
  },
  mn: {
    kicker: "A-JET-ИЙН ҮЙЛЧИЛГЭЭ", title: "Нислэг ба нэмэлт үйлчилгээ.",
    intro: "Захиалгат нислэг, хоолны үйлчилгээ, зураг авалт болон автомашинаар тосох, хүргэх үйлчилгээг бидэнтэй тохиролцоно уу. Манай баг ямар үйлчилгээ авах боломжтойг үнэ, нөхцөлийн хамт мэдэгдэнэ.",
    request: "Үйлчилгээний хүсэлт илгээх", all: "Бүх үйлчилгээ", serviceLabel: "Үндсэн үйлчилгээ", extrasLabel: "Нэмэлт үйлчилгээ", extrasNote: "Нэмэлтээр авах үйлчилгээгээ сонгоно уу. Манай баг үйлчилгээ тус бүрийг үзүүлэх боломжтой эсэх болон үнийг тусад нь мэдэгдэнэ.",
    services: [
      { id: "charter", index: "01", name: "Захиалгат нислэг", body: "Ажил хэрэг, аялал, тэмдэглэлт үйл явдалд зориулсан нисдэг тэрэгний захиалгат нислэг. Үнийн санал авахын тулд нислэгийн чиглэл, огноо, зорчигчдын тоог илгээнэ үү.", detail: "Та хамт олон, гэр бүл, найз нөхөдтэйгөө EC145 нисдэг тэргээр аялах боломжтой. Хаанаас хаашаа нисэх, ямар тээштэй явах, цааш аяллаа хэрхэн үргэлжлүүлэхээ бидэнд мэдэгдэнэ үү. Манай баг нисдэг тэрэгний бэлэн байдал, буух талбай, түлш нэмж цэнэглэх шаардлагатай эсэхийг нягталсны дараа нислэгийг баталгаажуулна.", image: "/img/ajet/ec145-rooftop.webp", alt: "Хотын барилгын дээвэр дээрх буух талбайд буй A-JET EC145 нисдэг тэрэг" },
      { id: "catering", index: "02", name: "Хоолны үйлчилгээ", body: "Аялал, арга хэмжээнийхээ хоол, зууш, ундааг манайхаас захиалах боломжтой. Цэс, зочдын тоо, үйлчлэх хэлбэрийг манай багтай урьдчилан тохиролцоно.", detail: "Хаана, хэзээ, хэдэн хүнд үйлчлэхийг мэдэгдэнэ үү. Хоолны тусгай хэрэгцээ байвал мөн дурдана уу. Манай баг тухайн өдөр үйлчлэх боломжтой эсэхийг мэдэгдэж, цэс, үйлчлэх хэлбэрийг тантай тохиролцоно.", image: "/img/ajet/ec145-cabin.webp", alt: "A-JET EC145 нисдэг тэрэгний зорчигчийн бүхээг" },
      { id: "photography", index: "03", name: "Гэрэл зураг, дүрс бичлэг", body: "Аялал, тэмдэглэлт өдөр, тусгай төсөлдөө зориулан зураг авалт захиалах боломжтой. Юуг зураг, бичлэгт буулгуулах, бэлэн материалыг хэрхэн ашиглахаа бидэнд мэдэгдэнэ үү.", detail: "Зураг авалтын зорилго, байршил, огноо, зураг, бичлэгт тавих шаардлагаа илгээнэ үү. Зураг авалтын баг, тоног төхөөрөмж, хуваарь, шаардлагатай зөвшөөрлийн талаар урьдчилан тохиролцоно. Агаараас хийх тусгай зураг авалт болон камер суурилуулах асуудлыг нислэгийн үйл ажиллагааны баг тусад нь хянана.", image: "/img/places/orkhon-valley.webp", alt: "Орхоны хөндийн гол, тал нутаг" },
    ],
    catering: "Хоолны үйлчилгээ", photography: "March Nine-ийн мэргэжлийн зураг авалт", transfers: "Хувийн тээврийн үйлчилгээ", camper: "The Apollo Restaurant-ийн явуулын кампер", vehicle: "Автомашин түрээс",
    cabinKicker: "EC145-ийн бүхээг", cabinTitle: "Гэр бүл, хамт олноороо аялах бүхээг.",
    cabinIntro: "Airbus EC145 нь найм хүртэлх зорчигчийн суудалтай. Таны сонгосон чиглэл, зорчигчдын тоо, ачааны хэмжээнд тохирох эсэхийг манай баг нягталж мэдэгдэнэ.",
    seats: "8 хүртэл", seatsLabel: "Зорчигчийн суудал", engines: "2", enginesLabel: "Хөдөлгүүр", cabinNote: "Нисдэг тэрэгний тохиргоо, чиглэл, нислэгийн нөхцөлөөс хамааран зорчигчдын тоо, тээвэрлэх ачааны хэмжээг баталгаажуулна.",
    care: [
      { title: "Нислэгийн өмнөх мэдээлэл", body: "Уулзах газар, цагийг урьдчилан мэдэгдэж, нислэгийн өмнө аюулгүй ажиллагааны зааварчилгаа өгнө." },
      { title: "Зорчигчийн хэрэгцээ", body: "Суудал, чихэвч, ачаатай холбоотой хүсэлт болон танд ямар туслалцаа хэрэгтэйг аяллын өмнө мэдэгдэнэ үү." },
      { title: "Таны сонголт", body: "Аяллын хөтөлбөр, зураг авах эсэх болон бусад хүсэлтээ манай багтай урьдчилан тохиролцоно уу." },
    ],
    transferKicker: "Автомашинаар тосох, хүргэх", transferTitle: "Нислэгийн дараах тээврээ төлөвлөнө үү.",
    transferBody: "Нисэх буудлаас тосох, нисэх буудалд эсвэл аяллын дараагийн цэгт хүргэх хүсэлтээ A-JET-д илгээнэ үү. A-JET-ийн хоёр автомашинаар үйлчлэхээр бэлтгэж байгаа тул тухайн өдөр үйлчлэх боломжтой эсэхийг манай багаас урьдчилан лавлана уу.",
    transferStatus: "Тээврийн үйлчилгээ · урьдчилсан хүсэлтээр", transferAction: "Тээврийн хүсэлт илгээх",
    requestsTitle: "Нислэгийн хүсэлтээ илгээнэ үү.", requestsBody: "Та хүсэлтээ хэдийд ч цахимаар илгээж болно. Нислэг үйлдэх боломж нь нислэгийн хуваарь, багийн бэлэн байдал, техникийн үйлчилгээ, цаг агаараас хамаарна. Хүсэлтийг тань хүлээн авсны дараа манай баг тантай холбогдоно. Нислэгийн захиалгыг тусад нь баталгаажуулна.",
    missionsTitle: "Аялал, онцгой мөч, чухал үүрэг.", missions: [
      { title: "Монгол орноор аялах", body: "Гадаадын зочдын аяллын хөтөлбөрт нийцүүлэн хувийн нислэг, нэмэлт үйлчилгээг хамтад нь төлөвлөнө." },
      { title: "Албан болон хувийн аялал", body: "Уулзалт, алс газар зорчих аялал, дотнын хүмүүстэйгээ өнгөрүүлэх цагт тань нийцүүлэн нислэгийн хуваарь гаргана." },
      { title: "Эрэн хайх, аврах ажиллагааны дэмжлэг", body: "A-JET эрэн хайх, аврах ажиллагаанд оролцдог. Тусгай хүсэлтийг холбогдох үйл ажиллагааны багтай хамтран хянана. Энэ цахим хуудсаар яаралтай тусламжийн дуудлага хүлээн авахгүй." },
    ],
    pricingTitle: "Аяллын үнийн санал.", pricingBody: "Чиглэл, явах өдөр, шаардлагатай үйлчилгээгээ мэдэгдэнэ үү. Манай баг тухайн өдөр үйлчлэх боломжийг нягталж, үнэ, төлбөрийн болон захиалгын нөхцөлийг тусгасан үнийн саналыг бичгээр хүргэнэ.",
    faq: [
      ["Нэмэлт үйлчилгээ авч болох уу?", "Болно. Хоолны үйлчилгээ, гэрэл зураг, дүрс бичлэгийг нислэгийн хүсэлтдээ нэмнэ үү. Боломж, хамрах хүрээг тусад нь баталгаажуулна."],
      ["Хэдэн зорчигч нисэх боломжтой вэ?", "Нэг нисдэг тэргээр найм, хоёр нисдэг тэргээр 16 хүртэл зорчигч ниснэ. Эцсийн тоо, ачааны хэмжээ бүхээгийн зохион байгуулалт, чиглэл, ачаалал, нислэгийн нөхцөлөөс хамаарна."],
      ["Өвлийн улиралд хүсэлт илгээж болох уу?", "Болно. Хүсэлтийг хэдийд ч илгээж болно. Өвлийн техникийн үйлчилгээ, нисгэгчийн сургалт, цаг агаар, улирлын хуваарь нөлөөлж болзошгүй тул огноог манай баг баталгаажуулна."],
      ["Цахим хүсэлт илгээснээр нислэг баталгаажих уу?", "Үгүй. Хүсэлтийг нягталж, боломж, үйлчилгээний мэдээлэл, үнийн саналыг илгээнэ. Захиалгыг дараа нь тусад нь баталгаажуулна."],
    ],
  },
} as const);

export const serviceName = (locale: Locale, id: RequestServiceId) =>
  id === "vehicle" ? loc(vehicleRentalName, locale) : journeyCopy[locale].services.find((s) => s.id === id)!.name;

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("journey", journeyCopy);
registerUiText("vehicleRental", vehicleRentalName);
