import type { Locale } from "@/lib/i18n";
import { registerUiText } from "@/lib/ui-text-registry";

export const serviceIds = ["charter", "catering", "photography"] as const;
export type ServiceId = (typeof serviceIds)[number];
export const extraIds = ["catering", "photography", "transfers", "camper", "vehicle"] as const;
export type ExtraId = (typeof extraIds)[number];
export const isServiceId = (value: unknown): value is ServiceId => serviceIds.some((id) => id === value);
/** Request types: the three public services plus vehicle rental (request form, API, admin). */
export const requestServiceIds = [...serviceIds, "vehicle"] as const;
export type RequestServiceId = (typeof requestServiceIds)[number];
export const isRequestServiceId = (value: unknown): value is RequestServiceId => requestServiceIds.some((id) => id === value);
export const vehicleRentalName = { en: "Vehicle rental", mn: "Машин түрээс" } as const;

export const journeyCopy = {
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
    cabinView: "Cabin", exteriorView: "Exterior", studioView: "Explore in 3D", cabinAlt: "Actual A-JET EC145 passenger cabin with seating and headsets", exteriorAlt: "Actual A-JET EC145 helicopter parked on a city rooftop helipad",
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
      ["Can I arrange more than a flight?", "Yes. Request catering, photography or video, and arrival or departure transfers in the same enquiry. Availability and scope are confirmed separately."],
      ["How many passengers can travel?", "The EC145 cabin can accommodate up to eight passengers. The final number and baggage allowance depend on configuration, route, loading and operational conditions."],
      ["Can I enquire during winter?", "Yes. Requests can be sent online at any time. Winter maintenance, crew training, weather and the seasonal schedule may affect availability; our team will confirm your dates."],
      ["Does an online request confirm my flight?", "No. A-JET reviews your itinerary and sends availability, service details and a written quotation. A booking is confirmed separately with the team."],
    ],
  },
  mn: {
    kicker: "A-JET-ИЙН ҮЙЛЧИЛГЭЭ", title: "Нислэг болон нэмэлт үйлчилгээ.",
    intro: "Захиалгат нислэгээс гадна хоолны үйлчилгээ, зураг авалт, угтах, үдэх тээврээ бидэнтэй тохиролцоорой. Үйлчилгээ бүрийн боломж, үнэ болон нөхцөлийг манай баг мэдэгдэнэ.",
    request: "Үйлчилгээний хүсэлт илгээх", all: "Бүх үйлчилгээ", serviceLabel: "Үндсэн үйлчилгээ", extrasLabel: "Нэмэлт үйлчилгээ", extrasNote: "Нэмэлтээр авах үйлчилгээгээ сонгоорой. Үйлчилгээ бүрийн боломж, үнийг манай баг тусад нь мэдэгдэнэ.",
    services: [
      { id: "charter", index: "01", name: "Захиалгат нислэг", body: "Ажил хэрэг, аялал, тэмдэглэлт үйл явдалд зориулсан нисдэг тэрэгний нислэг. Чиглэл, явах өдөр, зорчигчдын тоогоо илгээж үнийн санал аваарай.", detail: "EC145 нисдэг тэргээр хамт олноороо, гэр бүл, найз нөхдөөрөө аялаарай. Хаанаас хаашаа нисэх, ямар ачаатай явах, цаашдын аяллаа хэрхэн үргэлжлүүлэхээ бидэнд хэлээрэй. Манай баг нисдэг тэрэгний бэлэн байдал, буух талбай, түлш цэнэглэх хэрэгцээг шалгасны дараа нислэгийг баталгаажуулна.", image: "/img/ajet/ec145-rooftop.webp", alt: "Хотын дээврийн буух талбай дээрх A-JET EC145 нисдэг тэрэг" },
      { id: "catering", index: "02", name: "Кейтеринг үйлчилгээ", body: "Аялал, арга хэмжээнийхээ хоол, зууш, ундааг манай кейтеринг үйлчилгээгээр захиалаарай. Цэс, зочдын тоо, үйлчлэх хэлбэрийг манай багтай урьдчилан тохиролцоно.", detail: "Хаана, хэзээ, хэдэн хүнд үйлчлэх болон хоолны тусгай хэрэгцээгээ мэдэгдээрэй. Манай баг цэс, үйлчлэх хэлбэр, тухайн өдрийн боломжийг тохиролцож танд хариу өгнө.", image: "/img/ajet/ec145-cabin.webp", alt: "A-JET EC145 нисдэг тэрэгний зорчигчийн бүхээг" },
      { id: "photography", index: "03", name: "Гэрэл зураг, видео бичлэг", body: "Аялал, тэмдэглэлт өдөр эсвэл тусгай төсөлдөө зураг авалт захиалаарай. Юуг зурагт буулгах, бэлэн материалыг хэрхэн ашиглахаа бидэнд хэлээрэй.", detail: "Зураг авалтын зорилго, байршил, огноо болон хүлээн авах зураг, бичлэгийн шаардлагаа илгээгээрэй. Баг, тоног төхөөрөмж, хуваарь, шаардлагатай зөвшөөрлийг урьдчилан тохиролцоно. Агаарын тусгай зураг авалт, камерын суурилуулалтыг нислэгийн үйл ажиллагааны баг тусад нь хянана.", image: "/img/places/orkhon-valley.webp", alt: "Орхоны хөндийн гол, тал нутаг" },
    ],
    catering: "Кейтеринг үйлчилгээ", photography: "March Nine-ийн мэргэжлийн зураг авалт", transfers: "Хувийн тээвэр (Private Transfer)", camper: "The Apollo Restaurant-ийн явуулын кампер", vehicle: "Машин түрээс",
    cabinKicker: "EC145-ийн бүхээг", cabinTitle: "Гэр бүл, хамт олноороо аялах бүхээг.",
    cabinIntro: "Airbus EC145 нь найм хүртэлх зорчигчийн суудалтай. Таны чиглэл, зорчигчдын тоо болон ачаанд тохирох эсэхийг манай баг шалгаж мэдэгдэнэ.",
    seats: "8 хүртэл", seatsLabel: "Зорчигчийн суудал", engines: "2", enginesLabel: "Хөдөлгүүр", cabinNote: "Тухайн нисдэг тэрэгний тохиргоо, чиглэл, нислэгийн нөхцөлөөс хамааран зорчигчийн тоо, ачааны боломжийг баталгаажуулна.",
    cabinView: "Бүхээг", exteriorView: "Гаднаас", studioView: "3D-ээр үзэх", cabinAlt: "Суудал, чихэвчтэй A-JET EC145-ийн бодит зорчигчийн бүхээг", exteriorAlt: "Хотын дээврийн буух талбайд зогсож буй A-JET EC145-ийн бодит зураг",
    care: [
      { title: "Нислэгийн өмнөх мэдээлэл", body: "Уулзах газар, цагийг урьдчилан мэдэгдэж, нислэгийн өмнө аюулгүй ажиллагааны зааварчилгаа өгнө." },
      { title: "Зорчигчийн хэрэгцээ", body: "Суудал, чихэвч, ачаа болон туслалцаа шаардлагатай эсэхээ аяллын өмнө бидэнд хэлээрэй." },
      { title: "Таны сонголт", body: "Аяллын хөтөлбөр, зураг авах эсэх болон бусад хүсэлтээ манай багтай урьдчилан тохиролцоорой." },
    ],
    transferKicker: "Угтах, үдэх тээвэр", transferTitle: "Нислэгийн дараах тээврээ ч төлөвлөөрэй.",
    transferBody: "Нисэх буудлаас угтах, үдэх эсвэл аяллын дараагийн цэгт хүргэх тээврийн хүсэлтээ A-JET-д илгээгээрэй. A-JET-ийн хоёр автомашинаар үйлчлэхээр бэлтгэж байгаа тул тухайн өдрийн боломжийг манай багтай урьдчилан лавлана уу.",
    transferStatus: "Тээврийн үйлчилгээ · урьдчилсан хүсэлтээр", transferAction: "Тээврийн хүсэлт илгээх",
    requestsTitle: "Нислэгийн хүсэлтээ илгээгээрэй.", requestsBody: "Цахимаар хэдийд ч хүсэлт илгээж болно. Нислэгийн боломж нь хуваарь, багийн бэлэн байдал, техникийн үйлчилгээ, цаг агаараас хамаарна. Хүсэлт хүлээн авсны дараа манай баг тантай холбогдоно. Нислэгийг тусад нь баталгаажуулна.",
    missionsTitle: "Аялал, онцгой мөч, чухал үүрэгт.", missions: [
      { title: "Монголыг нээх аялал", body: "Гадаадын зочдын аялалд нислэг болон нэмэлт үйлчилгээг хөтөлбөрийн дагуу нэгтгэн төлөвлөнө." },
      { title: "Бизнес ба хувийн аялал", body: "Уулзалт, алслагдсан чиглэл, эрхэм хүмүүстэйгээ өнгөрүүлэх цагт тань тохирсон хуваарь." },
      { title: "Эрэн хайх, аврах ажиллагааны дэмжлэг", body: "A-JET эрэн хайх, аврах ажиллагаанд оролцдог. Тусгай хүсэлтийг холбогдох үйл ажиллагааны багтай хянана. Энэ вэбсайт нь яаралтай тусламжийн дуудлага хүлээн авах суваг биш." },
    ],
    pricingTitle: "Аяллынхаа үнийн саналыг аваарай.", pricingBody: "Чиглэл, явах өдөр, шаардлагатай үйлчилгээгээ бичээрэй. Манай баг боломжийг шалгаад үнэ, төлбөр болон захиалгын нөхцөлийг бичгээр хүргэнэ.",
    faq: [
      ["Нислэгээс гадна үйлчилгээ авч болох уу?", "Болно. кейтеринг, гэрэл зураг, видео болон угтах, үдэх тээврийн хүсэлтийг нэг дор илгээж болно. Үйлчилгээ бүрийн боломж, хүрээг тусад нь баталгаажуулна."],
      ["Хэдэн зорчигч нисэх боломжтой вэ?", "EC145-ийн бүхээгт найм хүртэлх зорчигч багтана. Эцсийн тоо, ачааны боломж нь тохиргоо, чиглэл, ачаалал болон нислэгийн нөхцөлөөс хамаарна."],
      ["Өвлийн улиралд хүсэлт илгээж болох уу?", "Болно. Цахим хүсэлтээ хэдийд ч илгээж болно. Өвлийн техникийн үйлчилгээ, нисгэгчийн сургалт, цаг агаар, улирлын хуваарь нислэгийн боломжид нөлөөлөх тул огноог манай баг баталгаажуулна."],
      ["Цахим хүсэлт илгээснээр нислэг баталгаажих уу?", "Үгүй. A-JET аяллын мэдээллийг хянаж, боломж, үйлчилгээний дэлгэрэнгүй, үнийн саналыг илгээнэ. Захиалгыг багтай тусад нь баталгаажуулна."],
    ],
  },
} as const;

export const serviceName = (locale: Locale, id: RequestServiceId) =>
  id === "vehicle" ? vehicleRentalName[locale] : journeyCopy[locale].services.find((s) => s.id === id)!.name;

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("journey", journeyCopy);
registerUiText("vehicleRental", vehicleRentalName);
