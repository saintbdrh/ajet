// Choosing a point on the map (components/MapPicker.tsx). Built-in wording; the admin Text screen can change every string here (lib/ui-dictionaries.ts).
import { registerUiText } from "@/lib/ui-text-registry";
import { withZh } from "@/lib/zh";

export const mapPickerText = withZh({
  mn: {
    search: "Газрын нэр эсвэл координат (47.92, 106.92)", lat: "Өргөрөг", lng: "Уртраг", apply: "Координат оруулах", none: "Олдсонгүй",
    invalid: "Өргөрөг −90…90, уртраг −180…180 байх ёстой.", hint: "Газрын зураг дээр дарж эсвэл тэмдэглэгээг чирч цэгээ сонгоно уу.",
    satellite: "Хиймэл дагуул", map: "Газрын зураг", loading: "Газрын зургийг ачаалж байна…", failed: "Газрын зургийг ачаалж чадсангүй. Координатыг гараар оруулна уу.",
    open: "Google Maps-д нээх",
  },
  en: {
    search: "Place name or coordinates (47.92, 106.92)", lat: "Latitude", lng: "Longitude", apply: "Use coordinates", none: "No match",
    invalid: "Latitude must be −90…90 and longitude −180…180.", hint: "Click the map or drag the pin to choose the point.",
    satellite: "Satellite", map: "Map", loading: "Loading the map…", failed: "The map could not load. Enter the coordinates by hand.",
    open: "Open in Google Maps",
  },
} as const);

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("mapPicker", mapPickerText);
