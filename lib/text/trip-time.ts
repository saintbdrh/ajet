// The departure time picker of the booking forms (components/booking/TripDates.tsx). Built-in wording; the admin Text screen can change every string here (lib/ui-dictionaries.ts).
import { registerUiText } from "@/lib/ui-text-registry";

export const tripTimeText = {
  mn: { choose: "Цаг сонгох", pick: "Хөөрөх цагаа сонгоно уу", groups: ["Өглөө", "Өдөр", "Орой"], done: "Болсон" },
  en: { choose: "Choose time", pick: "Pick a departure time", groups: ["Morning", "Midday", "Evening"], done: "Done" },
} as const;

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("tripTime", tripTimeText);
