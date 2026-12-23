// The place picker with aimags and soums (components/booking/LocationPicker.tsx). Built-in wording; the admin Text screen can change every string here (lib/ui-dictionaries.ts).
import { registerUiText } from "@/lib/ui-text-registry";
import { withZh } from "@/lib/zh";

export const locationPickerText = withZh({
  mn: {
    choose: "Байршил сонгох", search: "Аймаг, сум, дүүргээр хайх", soums: "Сумууд", districts: "Дүүргүүд", back: "Бүх аймаг",
    whole: "бүхэлдээ", custom: "Өөр байршил оруулах", customTitle: "Өөр байршил", name: "Байршлын нэр", namePh: "Жишээ: Хагийн Хар нуур",
    region: "Аймаг / бүс (заавал биш)", regionPh: "Жишээ: Төв аймаг", landing: "Буух талбайн тайлбар (заавал биш)", landingPh: "Тэгш газар, гол, зам, барилга хүртэлх зай гэх мэт",
    notes: "Нэмэлт тэмдэглэл (заавал биш)", save: "Хадгалах", cancel: "Болих", needName: "Байршлын нэрийг оруулна уу.", none: "Байршил олдсонгүй. Доорх “Өөр байршил оруулах” товчийг сонгоно уу.",
    open: "сумууд", close: "Хаах", resorts: "Амралтын газрууд", areas: "Аймаг, нийслэл", resort: "Амралтын газар", resortCount: "амралтын газар", openResorts: "амралтын газрууд", backList: "Буцах", popular: "Эрэлттэй чиглэлүүд", browse: "Аймаг, сумаар сонгох",
    onMap: "Газрын зургаас сонгох", mapName: "Байршлын нэр (заавал биш)", mapNamePh: "Жишээ: Голын эрэг дээрх талбай",
    mapUse: "Энэ цэгийг сонгох", mapPoint: "Газрын зураг дээрх цэг", needPoint: "Газрын зураг дээр цэгээ сонгоно уу.",
    mapNote: "Таны сонгосон цэг нь баталгаажсан буух талбай биш. Тухайн газарт буух боломжтой эсэхийг манай баг нягтална.",
  },
  en: {
    choose: "Choose a place", search: "Search aimag, soum or district", soums: "Soums", districts: "Districts", back: "All aimags",
    whole: "(whole area)", custom: "Enter another location", customTitle: "Another location", name: "Location name", namePh: "For example: Khagiin Khar Lake",
    region: "Aimag / region (optional)", regionPh: "For example: Töv aimag", landing: "Landing site description (optional)", landingPh: "Flat ground, river, roads, distance to buildings",
    notes: "Additional notes (optional)", save: "Save", cancel: "Cancel", needName: "Please enter the location name.", none: "No match. Use “Enter another location” below.",
    open: "soums", close: "Close", resorts: "Resorts", areas: "Aimags and the capital", resort: "Resort", resortCount: "resorts", openResorts: "resorts", backList: "Back", popular: "Popular destinations", browse: "Browse by region",
    onMap: "Choose on the map", mapName: "Name of the place (optional)", mapNamePh: "For example: Field by the river",
    mapUse: "Use this point", mapPoint: "Point on the map", needPoint: "Please choose a point on the map.",
    mapNote: "A point on the map is not an approved landing site. Our team checks where we can land.",
  },
} as const);

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("locationPicker", locationPickerText);
