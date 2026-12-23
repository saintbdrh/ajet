// The departure time picker of the booking forms (components/booking/TripDates.tsx). Built-in wording; the admin Text screen can change every string here (lib/ui-dictionaries.ts).
import { registerUiText } from "@/lib/ui-text-registry";
import { withZh } from "@/lib/zh";

export const tripTimeText = withZh({
  mn: { choose: "Цаг сонгох", pick: "Хөөрөх цагаа сонгоно уу", groups: ["Өглөө", "Өдөр", "Орой"], done: "Дуусгах", clock: "24 цагаар", hour: "Цаг", minute: "Минут", confirm: "Сонгох", close: "Хаах" },
  en: { choose: "Choose time", pick: "Pick a departure time", groups: ["Morning", "Midday", "Evening"], done: "Done", clock: "24-hour", hour: "Hour", minute: "Minute", confirm: "Confirm time", close: "Close" },
} as const);

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("tripTime", tripTimeText);
