// Dates and times as people read them, in Mongolian, English or Chinese. Dependency-free and server-safe

export type FormatLocale = "mn" | "en" | "zh";
const zhWeekdays = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];

const mnWeekdays = ["Ням", "Даваа", "Мягмар", "Лхагва", "Пүрэв", "Баасан", "Бямба"];

/** "2026-11-20" -> "2026 оны 11-р сарын 20, Баасан" / "Friday 20 November 2026". Returns the input if it is not a date. */
export function formatDay(value: string, locale: FormatLocale): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return value;
  if (locale === "zh") return `${year}年${month}月${day}日 ${zhWeekdays[date.getUTCDay()]}`;
  return locale === "mn"
    ? `${year} оны ${month}-р сарын ${day}, ${mnWeekdays[date.getUTCDay()]}`
    : new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

/**
 * A moment in Ulaanbaatar time, the time zone every flight and offer is planned in:
 * "2026 оны 11-р сарын 20, 18:00 (Улаанбаатарын цагаар)" / "20 November 2026, 18:00 (Ulaanbaatar time)".
 */
export function formatMoment(value: string | Date, locale: FormatLocale): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.valueOf())) return String(value);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Ulaanbaatar",
    }).formatToParts(date).map((part) => [part.type, part.value]),
  );
  const time = `${parts.hour}:${parts.minute}`;
  if (locale === "mn") return `${parts.year} оны ${Number(parts.month)}-р сарын ${Number(parts.day)}, ${time} (Улаанбаатарын цагаар)`;
  if (locale === "zh") return `${parts.year}年${Number(parts.month)}月${Number(parts.day)}日 ${time}（乌兰巴托时间）`;
  const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Ulaanbaatar" }).format(date);
  return `${day}, ${time} (Ulaanbaatar time)`;
}

// Compact forms for admin lists and tables. Browsers have no Mongolian month names (Intl "mn-MN" falls back to English
// "Nov 20, 2026"), so Mongolian is written by hand: "2026.11.20 18:17", "Бям 11.21", "2026 оны 11-р сар".

const TZ = "Asia/Ulaanbaatar";
const mnShortWeekdays: Record<string, string> = { Mon: "Дав", Tue: "Мяг", Wed: "Лха", Thu: "Пүр", Fri: "Баа", Sat: "Бям", Sun: "Ням" };

/** The parts of a moment in Ulaanbaatar, or of a bare YYYY-MM-DD calendar day (read in UTC so it never shifts). */
function dateParts(value: string | Date) {
  const bare = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = typeof value === "string" ? new Date(bare ? `${value}T00:00:00Z` : value) : value;
  const zone = bare ? "UTC" : TZ;
  const map = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
    timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23",
  }).formatToParts(Number.isNaN(date.valueOf()) ? new Date(0) : date).map((part) => [part.type, part.value]));
  return { valid: !Number.isNaN(date.valueOf()), date, zone, ...map } as { valid: boolean; date: Date; zone: string; year: string; month: string; day: string; hour: string; minute: string; weekday: string };
}

/** "2026.11.20" / "20 Nov 2026". Empty gives "—"; anything that is not a date is returned as it is. */
export function formatShortDay(value: string | Date | null | undefined, locale: FormatLocale): string {
  if (!value) return "—";
  const p = dateParts(value);
  if (!p.valid) return String(value);
  if (locale === "zh") return `${p.year}年${Number(p.month)}月${Number(p.day)}日`;
  return locale === "mn" ? `${p.year}.${p.month}.${p.day}` : new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: p.zone }).format(p.date);
}

/** "2026.11.20 18:17" / "20 Nov 2026, 18:17", in Ulaanbaatar time. */
export function formatShortMoment(value: string | Date | null | undefined, locale: FormatLocale): string {
  if (!value) return "—";
  const p = dateParts(value);
  if (!p.valid) return String(value);
  if (locale === "zh") return `${p.year}年${Number(p.month)}月${Number(p.day)}日 ${p.hour}:${p.minute}`;
  return locale === "mn" ? `${p.year}.${p.month}.${p.day} ${p.hour}:${p.minute}` : new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: TZ }).format(p.date);
}

/** "Бям 11.21" / "Sat 21 Nov". */
export function formatShortWeekday(value: string, locale: FormatLocale): string {
  const p = dateParts(value);
  if (!p.valid) return value;
  if (locale === "zh") return `${Number(p.month)}月${Number(p.day)}日 ${zhWeekdays[p.date.getUTCDay()] ?? ""}`.trim();
  return locale === "mn" ? `${mnShortWeekdays[p.weekday] ?? p.weekday} ${p.month}.${p.day}` : new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: p.zone }).format(p.date);
}

/** "2026 оны 11-р сар" / "November 2026"; `short`: "2026.11" / "Nov 2026". */
export function formatMonthName(year: number, month: number, locale: FormatLocale, short = false): string {
  if (locale === "mn") return short ? `${year}.${String(month).padStart(2, "0")}` : `${year} оны ${month}-р сар`;
  if (locale === "zh") return `${year}年${month}月`;
  return new Intl.DateTimeFormat("en-GB", { month: short ? "short" : "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, 1)));
}
