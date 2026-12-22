// The organisations the site names as partners (client brief, section 6): Airbus, MIAT, March Nine, Intermed Hospital, SOS Medica Mongolia,
// and The Apollo Restaurant & Lounge for catering. Browser-safe.
//
// Logos: the site shows each partner's real logo once the file is supplied and permission confirmed. Put the file in public/img/partners
// and set `logo` below (for example "/img/partners/march-nine.svg"). Until then the partner's name is shown as plain text; the site never
// draws an imitation of someone else's logo.
import type { Locale } from "@/lib/i18n";
import { registerUiText } from "@/lib/ui-text-registry";

export type PartnerId = "airbus" | "miat" | "march-nine" | "intermed" | "sos" | "apollo" | "mongol-tour" | "butele" | "baatarvan" | "caravan";
/** `title`: the name written under the logo on the About page, in each language (proper names stay as the partner writes them). */
/** `logoLight`: the logo for a dark ground with no white plate (white, or the partner's own light colours), as on the About page and in
 *  the service pop-ups (22 December 2026); without it the usual logo is shown. */
export type Partner = { id: PartnerId; name: string; title: Record<Locale, string>; logo?: string; logoLight?: string; role: Record<Locale, string>; url?: string };

export const partners: Record<PartnerId, Partner> = {
  airbus: { id: "airbus", name: "Airbus", title: { mn: "Airbus", en: "Airbus" }, role: { mn: "Нисдэг тэрэг үйлдвэрлэгч", en: "Helicopter manufacturer" } },
  // MIAT and March Nine logos supplied by the client (December 2026). MIAT shows its plain wordmark, cut from the 70th-anniversary
  // logo the client sent (22 December 2026).
  miat: { id: "miat", name: "MIAT", title: { mn: "МИАТ", en: "MIAT Mongolian Airlines" }, logo: "/img/partners/miat.png", logoLight: "/img/partners/miat-light.png", role: { mn: "Үндэсний агаарын тээвэрлэгч", en: "National airline" } },
  "march-nine": { id: "march-nine", name: "March Nine", title: { mn: "March Nine Media", en: "March Nine Media" }, logo: "/img/partners/march-nine.png", logoLight: "/img/partners/march-nine-light.png", role: { mn: "Мэргэжлийн зураг авалт", en: "Professional photography" } },
  // Intermed and SOS Medica logos supplied by the client (December 2026) for the medical transport service.
  intermed: { id: "intermed", name: "Intermed Hospital", title: { mn: "Интермед Эмнэлэг", en: "Intermed Hospital" }, logo: "/img/partners/intermed.png", logoLight: "/img/partners/intermed-light.png", role: { mn: "Эмнэлэг", en: "Hospital" } },
  sos: { id: "sos", name: "SOS Medica Mongolia", title: { mn: "SOS Медика Монгол", en: "SOS Medica Mongolia" }, logo: "/img/partners/sos-medica.png", logoLight: "/img/partners/sos-medica-light.png", role: { mn: "Эмнэлгийн тусламж", en: "Medical assistance" } },
  // Logo supplied by the client (December 2026). The catering partner of the resort transfers and celebrations (client, 4 December 2026).
  apollo: { id: "apollo", name: "The Apollo Restaurant & Lounge", title: { mn: "The Apollo Restaurant & Lounge", en: "The Apollo Restaurant & Lounge" }, logo: "/img/partners/apollo.png", logoLight: "/img/partners/apollo-light.png", role: { mn: "Ресторан, хоолны үйлчилгээ", en: "Restaurant and catering" } },
  // Logo supplied by the client (December 2026) for the resort transfers card.
  butele: { id: "butele", name: "Butèle Resort", title: { mn: "Butèle Resort", en: "Butèle Resort" }, logo: "/img/partners/butele.png", logoLight: "/img/partners/butele-light.png", role: { mn: "Амралтын газар", en: "Resort" } },
  // Logo from the resort's own site (baatarvan.com), used with its permission (client, 22 December 2026). Gold, so it suits a dark ground as it is.
  baatarvan: { id: "baatarvan", name: "Baatarvan Resort", title: { mn: "Баатарван амралт", en: "Baatarvan Resort" }, logo: "/img/partners/baatarvan.png", logoLight: "/img/partners/baatarvan.png", role: { mn: "Амралтын газар", en: "Resort" } },
  // Logo supplied by the client (22 December 2026). Taupe on a clear ground, so it suits a dark ground as it is.
  caravan: { id: "caravan", name: "Gobi Caravanserai", title: { mn: "Gobi Caravanserai", en: "Gobi Caravanserai" }, logo: "/img/partners/caravan.png", logoLight: "/img/partners/caravan.png", role: { mn: "Амралтын газар", en: "Resort" } },
  // Logo supplied by the client (December 2026) for the hunting trip charter.
  "mongol-tour": { id: "mongol-tour", name: "Mongol Tour", title: { mn: "Монгол Тур", en: "Mongol Tour" }, logo: "/img/partners/mongol-tour.png", role: { mn: "Ан агнуурын аялал", en: "Hunting trips" } },
};

/** The partners shown together in the "Partners" strip, in this order: every partner a service is run with (22 December 2026).
 *  Airbus was taken off at the client's request (December 2026). */
export const partnerStrip: PartnerId[] = ["miat", "intermed", "sos", "march-nine", "apollo", "mongol-tour"];

/** The blog post about each partner (lib/blog-seed.ts, migration 0046): its page and pop-up show the partner's logo above the title. */
export const partnerPosts: Record<string, PartnerId> = { "partner-miat": "miat", "partner-intermed": "intermed", "partner-sos-medica": "sos", "partner-march-nine": "march-nine", "partner-apollo": "apollo", "partner-mongol-tour": "mongol-tour", "resort-butele": "butele", "resort-baatarvan": "baatarvan", "resort-caravan": "caravan" };

/** Posts about a partner or a partner resort. They are shown in the home page's Partners section, not in the blog (client, 22 December 2026). */
export const isPartnerPost = (id: string) => id in partnerPosts || /^(partner|resort)-/.test(id);

// The names under the logos and what each partner does can be changed on the admin Text screen ("All other text").
registerUiText("partners", partners);
