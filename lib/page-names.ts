// Readable names of the public pages, for admin screens that list them (website editor, search titles). Browser-safe.
import type { Locale } from "@/lib/i18n";

export const pageNames: Record<Locale, Record<string, string>> = {
  mn: {
    "": "Нүүр", "/fleet": "Нисдэг тэрэг",
    "/helipads": "Буух талбай", "/work": "Бидэнтэй хамтран ажиллах",
    "/about": "Бидний тухай", "/safety": "Аюулгүй ажиллагаа", "/privacy": "Нууцлал", "/estimate": "Аялал төлөвлөх",
    "/faq": "Түгээмэл асуулт", "/quote": "Хүсэлт илгээх", "/lounge": "Лоунж",
  },
  en: {
    "": "Home", "/fleet": "Fleet",
    "/helipads": "Helipads", "/work": "Work With Us", "/about": "About", "/safety": "Safety", "/privacy": "Privacy",
    "/estimate": "Plan a trip", "/faq": "FAQ", "/quote": "Request a flight", "/lounge": "Lounge",
  },
};

export const pageName = (locale: Locale, path: string): string => pageNames[locale][path] ?? (path || "/");
