// The calendar date picker (components/DatePicker.tsx). Built-in wording; the admin Text screen can change every string here (lib/ui-dictionaries.ts).
import { registerUiText } from "@/lib/ui-text-registry";

export const datePickerText = {
  mn: { choose: "Огноо сонгох", prev: "Өмнөх сар", next: "Дараагийн сар", flexible: "Уян хатан", morning: "Өглөө", afternoon: "Өдөр", evening: "Орой" },
  en: { choose: "Choose a date", prev: "Previous month", next: "Next month", flexible: "Flexible", morning: "Morning", afternoon: "Afternoon", evening: "Evening" },
};

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("datePicker", datePickerText);
