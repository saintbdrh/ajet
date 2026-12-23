// Readable names of the public pages, for admin screens that list them (website editor, search titles). Browser-safe.
import type { Locale, TextLocale } from "@/lib/i18n";
import { withZh } from "@/lib/zh";

const pageNames = withZh({
  mn: {
    "": "Нүүр",
    "/helipads": "Буух талбай", "/work": "Бидэнтэй хамтран ажиллах",
    "/about": "Бидний тухай", "/safety": "Аюулгүй ажиллагаа", "/privacy": "Нууцлал", "/estimate": "Аялал төлөвлөх",
    "/faq": "Түгээмэл асуулт", "/quote": "Хүсэлт илгээх", "/lounge": "Лоунж",
  },
  en: {
    "": "Home",
    "/helipads": "Helipads", "/work": "Work With Us", "/about": "About", "/safety": "Safety", "/privacy": "Privacy",
    "/estimate": "Plan a trip", "/faq": "FAQ", "/quote": "Request a flight", "/lounge": "Lounge",
  },
} satisfies Record<TextLocale, Record<string, string>>);

export const pageName = (locale: Locale, path: string): string => (pageNames[locale] as Record<string, string>)[path] ?? (path || "/");
