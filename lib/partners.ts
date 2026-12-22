// The organisations the site names as partners (client brief, section 6): Airbus, MIAT, March Nine, Intermed Hospital, SOS Medica Mongolia,
// and The Apollo Restaurant & Lounge for catering. Browser-safe.
//
// Logos: the site shows each partner's real logo once the file is supplied and permission confirmed. Put the file in public/img/partners
// and set `logo` below (for example "/img/partners/march-nine.svg"). Until then the partner's name is shown as plain text; the site never
// draws an imitation of someone else's logo.
import type { Locale } from "@/lib/i18n";
import { registerUiText } from "@/lib/ui-text-registry";

export type PartnerId = "airbus" | "miat" | "march-nine" | "intermed" | "sos" | "apollo" | "mongol-tour" | "butele";
export type Partner = { id: PartnerId; name: string; logo?: string; role: Record<Locale, string>; url?: string };

export const partners: Record<PartnerId, Partner> = {
  airbus: { id: "airbus", name: "Airbus", role: { mn: "Нисдэг тэрэг үйлдвэрлэгч", en: "Helicopter manufacturer" } },
  // MIAT and March Nine logos supplied by the client (December 2026).
  miat: { id: "miat", name: "MIAT", logo: "/img/partners/miat.png", role: { mn: "Үндэсний агаарын тээвэрлэгч", en: "National airline" } },
  "march-nine": { id: "march-nine", name: "March Nine", logo: "/img/partners/march-nine.png", role: { mn: "Мэргэжлийн зураг авалт", en: "Professional photography" } },
  // Intermed and SOS Medica logos supplied by the client (December 2026) for the medical transport service. Under their logos the
  // About page shows their names, as the client asked (December 2026).
  intermed: { id: "intermed", name: "Intermed Hospital", logo: "/img/partners/intermed.png", role: { mn: "Интермед Эмнэлэг", en: "Intermed Hospital" } },
  sos: { id: "sos", name: "SOS Medica Mongolia", logo: "/img/partners/sos-medica.png", role: { mn: "SOS Медика Монгол", en: "SOS Medica Mongolia" } },
  // Logo supplied by the client (December 2026). The catering partner of the resort transfers and celebrations (client, 4 December 2026).
  apollo: { id: "apollo", name: "The Apollo Restaurant & Lounge", logo: "/img/partners/apollo.png", role: { mn: "Ресторан, хоолны үйлчилгээ", en: "Restaurant and catering" } },
  // Logo supplied by the client (December 2026) for the hunting trip charter.
  // Logo supplied by the client (December 2026) for the resort transfers card.
  butele: { id: "butele", name: "Butèle Resort", logo: "/img/partners/butele.png", role: { mn: "Амралтын газар", en: "Resort" } },
  "mongol-tour": { id: "mongol-tour", name: "Mongol Tour", logo: "/img/partners/mongol-tour.png", role: { mn: "Ан агнуурын аялал", en: "Hunting trips" } },
};

/** The partners shown together in the "Partners" strip, in this order. Airbus was taken off at the client's request (December 2026). */
export const partnerStrip: PartnerId[] = ["miat", "march-nine", "intermed", "sos"];

// What each partner does (the names are proper names) can be changed on the admin Text screen ("All other text").
registerUiText("partners", partners);
