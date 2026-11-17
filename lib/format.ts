// Dates and times as people read them, in Mongolian or English. Dependency-free and server-safe
// (components/DatePicker.tsx is a client file, so emails and API routes cannot use its helpers).

export type FormatLocale = "mn" | "en";

const mnWeekdays = ["Ням", "Даваа", "Мягмар", "Лхагва", "Пүрэв", "Баасан", "Бямба"];

/** "2026-11-20" -> "2026 оны 11-р сарын 20, Баасан" / "Friday 20 November 2026". Returns the input if it is not a date. */
export function formatDay(value: string, locale: FormatLocale): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return value;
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
  const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Ulaanbaatar" }).format(date);
  return `${day}, ${time} (Ulaanbaatar time)`;
}
