// Readable names of the public pages, for admin screens that list them (website editor, search titles). Browser-safe.
import type { Locale } from "@/lib/i18n";

export const pageNames: Record<Locale, Record<string, string>> = {
  mn: {
    "": "Нүүр", "/fleet": "Нисдэг тэрэг", "/services": "Үйлчилгээ", "/services/charter": "Үйлчилгээ — захиалгат нислэг",
    "/services/catering": "Үйлчилгээ — хоол", "/services/photography": "Үйлчилгээ — зураг авалт", "/services/transfers": "Үйлчилгээ — тээвэр",
    "/airport-express": "Нисэх буудлын экспресс", "/helipads": "Буух талбай", "/lounges": "Амралтын танхим", "/careers": "Ажлын байр",
    "/about": "Бидний тухай", "/safety": "Аюулгүй ажиллагаа", "/privacy": "Нууцлал", "/estimate": "Аялал төлөвлөх",
    "/faq": "Түгээмэл асуулт", "/quote": "Хүсэлт илгээх",
  },
  en: {
    "": "Home", "/fleet": "Fleet", "/services": "Services", "/services/charter": "Services — charter", "/services/catering": "Services — catering",
    "/services/photography": "Services — photography", "/services/transfers": "Services — transfers", "/airport-express": "Airport express",
    "/helipads": "Helipads", "/lounges": "Lounges", "/careers": "Careers", "/about": "About", "/safety": "Safety", "/privacy": "Privacy",
    "/estimate": "Plan a trip", "/faq": "FAQ", "/quote": "Request a flight",
  },
};

export const pageName = (locale: Locale, path: string): string => pageNames[locale][path] ?? (path || "/");
