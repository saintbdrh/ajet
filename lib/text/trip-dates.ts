// The date picker of the booking forms (components/booking/TripDates.tsx). Built-in wording; the admin Text screen can change every string here (lib/ui-dictionaries.ts).
import { registerUiText } from "@/lib/ui-text-registry";
import { withZh } from "@/lib/zh";

export const tripDatesText = withZh({
  mn: {
    dates: "Огноо", choose: "Огноо сонгох", returnQ: "буцах өдөр?", prev: "Өмнөх сар", next: "Дараагийн сар", clear: "Огноо арилгах", done: "Дуусгах",
    pickDep: "Нисэх өдрөө сонгоно уу", pickRet: "Буцах өдрөө сонгоно уу", today: "өнөөдөр",
    booked: "захиалга дүүрсэн", bookedLegend: "Бүдгээр тэмдэглэсэн өдрүүдийн захиалга дүүрсэн тул сонгох боломжгүй",
    months: ["1-р сар", "2-р сар", "3-р сар", "4-р сар", "5-р сар", "6-р сар", "7-р сар", "8-р сар", "9-р сар", "10-р сар", "11-р сар", "12-р сар"],
    mon: ["1 сар", "2 сар", "3 сар", "4 сар", "5 сар", "6 сар", "7 сар", "8 сар", "9 сар", "10 сар", "11 сар", "12 сар"],
    wd: ["Ня", "Да", "Мя", "Лх", "Пү", "Ба", "Бя"], wdShort: ["Да", "Мя", "Лх", "Пү", "Ба", "Бя", "Ня"],
  },
  en: {
    dates: "Dates", choose: "Choose dates", returnQ: "return?", prev: "Previous month", next: "Next month", clear: "Clear dates", done: "Done",
    pickDep: "Pick a departure day", pickRet: "Now pick the return day", today: "today",
    booked: "fully booked", bookedLegend: "Faded days are fully booked and cannot be chosen",
    months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    mon: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    wd: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], wdShort: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
  },
} as const);

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("tripDates", tripDatesText);
