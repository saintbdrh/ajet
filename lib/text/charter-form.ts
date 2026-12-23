// The one request form (components/booking/RequestForm.tsx). Built-in wording; the admin Text screen can change every string here (lib/ui-dictionaries.ts).
import { registerUiText } from "@/lib/ui-text-registry";
import { withZh } from "@/lib/zh";

type Extra = "catering" | "transfers" | "camper" | "photography";
export const charterFormText = withZh({
  mn: {
    // Short names for the service list in the request form; a service without one shows its own title.
    serviceNames: { "airport-express": "Нисэх буудал ↔ хот", "air-ambulance": "Эмнэлгийн нислэг", "photo-film": "Агаарын зураг авалт", "scenic-tour": "Үзэсгэлэнт газраар аялах нислэг", "special-events": "Онцгой үйл явдал", "resort-transfers": "Амралтын газар", hunting: "Ан агнуурын аялал" },
    kicker: "Нислэгийн хүсэлт", title: "Нислэг хүсэх", service: "Үйлчилгээ", servicePrompt: "Та ямар төрлийн нислэг хүсэж байна вэ?", charter: "Захиалгат нислэг",
    scope: "Хаашаа нисэх вэ?", domestic: "Монгол Улс дотор", international: "Олон улс",
    intlIntro: "Монгол Улсаас хөрш хоёр орон болох ОХУ, БНХАУ болон Казахстан руу нислэг үйлдэх боломжтой.",
    both: "8-аас олон зорчигчтой бол хоёр нисдэг тэргээр нислэг зохион байгуулж болно. Манай баг тухайн өдөр хоёр нисдэг тэрэг ашиглах боломжтой эсэхийг нягталж, баталгаажуулна.",
    country: "Очих улс", city: "Хот, байршил (заавал биш)", cityPh: "Жишээ: Эрхүү",
    from: "Хаанаас", to: "Хаашаа", stop: "Буух цэг", add: "+ Буух цэг нэмэх",
    up: "Дээш шилжүүлэх", down: "Доош шилжүүлэх", remove: "Хасах", date: "Огноо", pax: "Зорчигчийн тоо",
    time: "Хөөрөх цаг", flexible: "Цаг уян хатан", nightTitle: "Яагаад шөнө нисдэггүй вэ?",
    contact: "Холбоо барих мэдээлэл", name: "Овог, нэр", phone: "Утас", email: "И-мэйл", org: "Байгууллага (заавал биш)",
    notes: "Аяллын нэмэлт мэдээлэл (заавал биш)", notesPh: "Ачаа тээш, тусгай хүсэлт, цагийн хуваарь",
    conditions: "Цаг агаар, нислэгийн зөвшөөрөл",
    weatherTitle: "Цаг агаар",
    weather: "Хүчтэй салхи, нам үүл, үзэгдэх орчин муудах зэргээс шалтгаалан нислэгийг хойшлуулах, цагийг нь өөрчлөх шаардлага гарч болно. Энэ тохиолдолд манай баг танд мэдэгдэнэ.",
    permitTitle: "Нислэг үйлдэх зөвшөөрөл",
    permit: "Нислэг бүрд холбогдох байгууллагын зөвшөөрөл шаардлагатай. Олон улсын нислэг үйлдэх, хилийн бүс, тусгай хамгаалалттай газар болон хот дотор буухад нэмэлт зөвшөөрөл, бичиг баримт (паспорт, виз зэрэг) шаардлагатай байж болно. Манай баг шаардлагатай зүйлсийг урьдчилан зохицуулж, танд мэдэгдэнэ.",
    extras: "Нэмэлт үйлчилгээ (заавал биш)",
    extra: {
      catering: { name: "Хоолны үйлчилгээ" },
      transfers: { name: "Хувийн тээвэр" },
      camper: { name: "Зөөврийн гал тогоо" },
      photography: { name: "Зураг авалт" },
    } as Record<Extra, { name: string }>,
    notConfirmed: "Хүсэлт илгээснээр нислэг баталгаажихгүй. Манай баг нислэгийн чиглэл, цаг, үнийг баталгаажуулна.", send: "Хүсэлт илгээх", sending: "Илгээж байна…",
    summary: "Нислэгийн хүсэлт", sFrom: "Хаанаас", sStops: "Очих газрууд", sScope: "Нислэг", sRoute: "Бүтэн чиглэл", sPax: "Зорчигчийн тоо", sDate: "Хөөрөх өдөр",
    sTime: "Хөөрөх цаг", sExtras: "Нэмэлт", none: "Үгүй", sContact: "Холбоо барих", notSet: "Чиглэлээ сонгоно уу",
    needFrom: "Хөөрөх газраа сонгоно уу.", needStops: "Очих газар бүрээ сонгоно уу.", needCountry: "Очих улсаа сонгоно уу.", sameAsFrom: "Эхний очих газар хөөрөх газраас өөр байх ёстой.",
    repeated: "Нэг газрыг дараалан хоёр удаа сонгосон байна. Буух цэгүүдээ нягтална уу.", needDate: "Хөөрөх өдрөө сонгоно уу.", pastDate: "Хөөрөх өдөр өнөөдрөөс хойш байх ёстой.",
    needName: "Нэрээ бичнэ үү.", needPhone: "Утасны дугаараа зөв бичнэ үү (жишээ: 9911 2233).", needEmail: "И-мэйл хаягаа зөв бичнэ үү.",
    fullDay: "Энэ өдрийн захиалга дүүрсэн байна. Өөр өдөр сонгоно уу.",
    okTitle: "Хүсэлтийг хүлээн авлаа", ok: "Таны нислэгийн хүсэлтийг хүлээн авлаа. Манай баг нислэгийн чиглэл, тухайн өдөр нисэх боломж, үнийг нягтлаад тантай холбогдоно.",
    reference: "Хүсэлтийн дугаар", again: "Шинэ хүсэлт",
  },
  en: {
    serviceNames: { "airport-express": "Airport ↔ Ulaanbaatar", "air-ambulance": "Medical flight", "photo-film": "Aerial photography", "scenic-tour": "Scenic tour", "special-events": "Special occasion", "resort-transfers": "Resort transfer", hunting: "Hunting trip" },
    kicker: "Flight request", title: "Request a flight", service: "Service", servicePrompt: "What kind of flight do you need?", charter: "Private charter",
    scope: "Where are you flying?", domestic: "Within Mongolia", international: "International",
    intlIntro: "We fly from Mongolia to our two neighbours, Russia and China, and to Kazakhstan.",
    both: "For groups larger than eight, we can arrange both helicopters, subject to availability.",
    country: "Country", city: "City or place (optional)", cityPh: "For example: Irkutsk",
    from: "From", to: "To", stop: "Stop", add: "+ Add a stop",
    up: "Move up", down: "Move down", remove: "Remove", date: "Departure date", pax: "Passengers",
    time: "Departure time", flexible: "Flexible time", nightTitle: "Why no night flights?",
    contact: "Contact details", name: "Full name", phone: "Phone", email: "Email", org: "Company (optional)",
    notes: "Travel notes (optional)", notesPh: "Luggage, special requests, timing",
    conditions: "Weather and flight permits",
    weatherTitle: "Weather",
    weather: "Flights depend on the weather. Strong winds, low cloud or poor visibility may delay a flight. We’ll let you know if the time needs to change.",
    permitTitle: "Flight permits",
    permit: "Flights require permits from the relevant authorities. International trips, border areas, protected areas and city landings may need additional approvals and documents, such as passports or visas. Our team will arrange what’s needed and let you know.",
    extras: "Extra services (optional)",
    extra: {
      catering: { name: "Catering" },
      transfers: { name: "Private transfer" },
      camper: { name: "Mobile camper" },
      photography: { name: "Photography" },
    } as Record<Extra, { name: string }>,
    notConfirmed: "Sending this request does not confirm a flight. Our team will confirm the route, time and price.", send: "Send request", sending: "Sending…",
    summary: "Flight request", sFrom: "From", sStops: "Destinations", sScope: "Flight", sRoute: "Full route", sPax: "Passengers", sDate: "Departure",
    sTime: "Departure time", sExtras: "Extras", none: "None", sContact: "Contact", notSet: "Choose your route",
    needFrom: "Please choose the departure.", needStops: "Please choose every destination.", needCountry: "Please choose the country.", sameAsFrom: "The first destination must differ from the departure.",
    repeated: "The same place appears twice in a row. Please check the stops.", needDate: "Please choose the departure date.", pastDate: "The departure date cannot be in the past.",
    needName: "Please enter your name.", needPhone: "Please enter a valid phone number (for example 9911 2233).", needEmail: "Please enter a valid email address.",
    fullDay: "That day is fully booked. Please choose another day.",
    okTitle: "Request received", ok: "Your flight request has been received. Our team will review the route, availability, and pricing before contacting you.",
    reference: "Request number", again: "New request",
  },
} as const);

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("charterForm", charterFormText);
