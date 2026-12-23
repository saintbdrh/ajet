// The organisations the site names as partners (client brief, section 6): Airbus, MIAT, March Nine, Intermed Hospital, SOS Medica Mongolia,
// and The Apollo Restaurant & Lounge for catering. Browser-safe.
//
// Logos: the site shows each partner's real logo once the file is supplied and permission confirmed. Put the file in public/img/partners
// and set `logo` below (for example "/img/partners/march-nine.svg"). Until then the partner's name is shown as plain text; the site never
// draws an imitation of someone else's logo.
import { z } from "zod";
import type { Locale, TextLocale } from "@/lib/i18n";
import { STATIC_IMAGE_PATTERN, UPLOAD_KEY_PATTERN, mediaUrl } from "@/lib/media";
import { registerUiText } from "@/lib/ui-text-registry";

export type PartnerId = "airbus" | "miat" | "march-nine" | "intermed" | "sos" | "apollo" | "mongol-tour" | "butele" | "baatarvan" | "caravan" | "toilogt" | "salus";
/** `title`: the name written under the logo on the About page, in each language (proper names stay as the partner writes them). */
/** `logoLight`: the logo for a dark ground with no white plate (white, or the partner's own light colours), as on the About page and in
 *  the service pop-ups (22 December 2026); without it the usual logo is shown. */
export type Partner = { id: PartnerId; name: string; title: Record<TextLocale, string>; logo?: string; logoLight?: string; role: Record<TextLocale, string>; url?: string };

export const partners: Record<PartnerId, Partner> = {
  airbus: { id: "airbus", name: "Airbus", title: { mn: "Airbus", en: "Airbus" }, role: { mn: "Нисдэг тэрэг үйлдвэрлэгч", en: "Helicopter manufacturer" } },
  // MIAT Technics, MIAT's maintenance (MRO) company, in place of the airline (client, 23 December 2026), with the logo the client sent.
  // March Nine logo supplied by the client (December 2026).
  miat: { id: "miat", name: "MIAT Technics", title: { mn: "MIAT Technics", en: "MIAT Technics" }, logo: "/img/partners/miat-technics.png", logoLight: "/img/partners/miat-technics-light.png", role: { mn: "Агаарын хөлгийн засвар үйлчилгээ", en: "Aircraft maintenance (MRO)" } },
  // Helicopter maintenance partner (client, 23 December 2026). Logo from the company's own site (salusaviation.com); the light version
  // turns its navy lettering white for a dark ground.
  salus: { id: "salus", name: "Salus Aviation", title: { mn: "Salus Aviation", en: "Salus Aviation" }, logo: "/img/partners/salus.svg", logoLight: "/img/partners/salus-light.svg", role: { mn: "Нисдэг тэрэгний засвар үйлчилгээ", en: "Helicopter maintenance (MRO)" }, url: "https://www.salusaviation.com/" },
  "march-nine": { id: "march-nine", name: "March Nine", title: { mn: "March Nine Media", en: "March Nine Media" }, logo: "/img/partners/march-nine.png", logoLight: "/img/partners/march-nine-light.png", role: { mn: "Мэргэжлийн зураг авалт", en: "Professional photography" } },
  // Intermed and SOS Medica logos supplied by the client (December 2026) for the medical transport service.
  intermed: { id: "intermed", name: "Intermed Hospital", title: { mn: "Интермед эмнэлэг", en: "Intermed Hospital" }, logo: "/img/partners/intermed.png", logoLight: "/img/partners/intermed-light.png", role: { mn: "Эмнэлэг", en: "Hospital" } },
  sos: { id: "sos", name: "SOS Medica Mongolia", title: { mn: "SOS Медика Монгол", en: "SOS Medica Mongolia" }, logo: "/img/partners/sos-medica.png", logoLight: "/img/partners/sos-medica-light.png", role: { mn: "Эмнэлгийн тусламж", en: "Medical assistance" } },
  // Logo supplied by the client (December 2026). The catering partner of the resort transfers and celebrations (client, 4 December 2026).
  apollo: { id: "apollo", name: "The Apollo Restaurant & Lounge", title: { mn: "The Apollo Restaurant & Lounge", en: "The Apollo Restaurant & Lounge" }, logo: "/img/partners/apollo.png", logoLight: "/img/partners/apollo-light.png", role: { mn: "Ресторан, хоолны үйлчилгээ", en: "Restaurant and catering" } },
  // Logo supplied by the client (December 2026) for the resort transfers card.
  butele: { id: "butele", name: "Butèle Resort", title: { mn: "Butèle Resort", en: "Butèle Resort" }, logo: "/img/partners/butele.png", logoLight: "/img/partners/butele-light.png", role: { mn: "Амралтын газар", en: "Resort" } },
  // Logo from the resort's own site (baatarvan.com), used with its permission (client, 22 December 2026). Gold, so it suits a dark ground as it is.
  baatarvan: { id: "baatarvan", name: "Baatarvan Resort", title: { mn: "Баатарван амралт", en: "Baatarvan Resort" }, logo: "/img/partners/baatarvan.png", logoLight: "/img/partners/baatarvan.png", role: { mn: "Амралтын газар", en: "Resort" } },
  // Logo supplied by the client (22 December 2026). Taupe on a clear ground, so it suits a dark ground as it is.
  caravan: { id: "caravan", name: "Gobi Caravanserai", title: { mn: "Gobi Caravanserai", en: "Gobi Caravanserai" }, logo: "/img/partners/caravan.png", logoLight: "/img/partners/caravan.png", role: { mn: "Амралтын газар", en: "Resort" } },
  // A partner resort with a blog post but no logo yet (22 December 2026): its post is in the Partners section without a logo.
  toilogt: { id: "toilogt", name: "Toilogt Camp", title: { mn: "Тойлогт кемп", en: "Toilogt Camp" }, role: { mn: "Амралтын газар", en: "Resort" } },
  // Logo supplied by the client (December 2026) for the hunting trip charter.
  "mongol-tour": { id: "mongol-tour", name: "Mongol Tour", title: { mn: "Монгол Тур", en: "Mongol Tour" }, logo: "/img/partners/mongol-tour.png", role: { mn: "Ан агнуурын аялал", en: "Hunting trips" } },
};

/** The partners shown together in the "Partners" strip, in this order: every partner a service is run with (22 December 2026).
 *  Airbus was taken off at the client's request (December 2026). */
export const partnerStrip: PartnerId[] = ["miat", "salus", "intermed", "sos", "march-nine", "apollo", "mongol-tour"];

/** The blog post about each partner (lib/blog-seed.ts, migration 0046): its pop-up shows the partner's logo above the title.
 *  Migration 0058 copies this into blog_posts.partner_id, which the Blog screen then changes; this list is only used before that. */
export const partnerPosts: Record<string, PartnerId> = { "partner-miat": "miat", "partner-salus": "salus", "partner-intermed": "intermed", "partner-sos-medica": "sos", "partner-march-nine": "march-nine", "partner-apollo": "apollo", "partner-mongol-tour": "mongol-tour", "resort-butele": "butele", "resort-baatarvan": "baatarvan", "resort-caravan": "caravan", "resort-toilogt": "toilogt" };

/** Posts about a partner or a partner resort (the partner chosen on the Blog screen). They are shown in the home page's Partners section,
 *  not in the blog (client, 22 December 2026). */
export const isPartnerPost = (post: { partner?: PartnerBadge | null }) => Boolean(post.partner);

export const isBuiltInPartner = (id: string): id is PartnerId => Object.hasOwn(partners, id);

/** What a page needs to show a partner's logo (or its name, without a logo): a built-in partner or one staff added (lib/partners-store.ts). */
export type PartnerBadge = { id: string; name: string; logo?: string; logoLight?: string };
export const builtInBadge = (id: PartnerId): PartnerBadge => ({ id, name: partners[id].name, logo: partners[id].logo, logoLight: partners[id].logoLight });

// Partners staff add on the admin Blog screen (table partners, migration 0058). Ids are made from the name and never reuse a built-in id.
export const PARTNER_ID_PATTERN = /^[a-z0-9][a-z0-9-]{1,39}$/;
const logoKey = z.string().trim().max(300).refine((key) => STATIC_IMAGE_PATTERN.test(key) || UPLOAD_KEY_PATTERN.test(key), "Choose a logo that finished uploading.");
export const partnerContentSchema = z.object({
  /** The name as the partner writes it: shown when there is no logo, and as the logo's text alternative. */
  name: z.string().trim().min(1, "Write the partner's name.").max(120),
  logo: logoKey.nullable(),
  /** The logo for a dark ground (white or light colours); without it the usual logo is shown. */
  logoLight: logoKey.nullable(),
});
export type PartnerContent = z.infer<typeof partnerContentSchema>;
export type CustomPartner = { id: string; content: PartnerContent; updatedBy: string; updatedAt: string };

export const customBadge = (partner: { id: string; content: PartnerContent }): PartnerBadge => ({
  id: partner.id, name: partner.content.name,
  logo: partner.content.logo ? mediaUrl(partner.content.logo) : undefined,
  logoLight: partner.content.logoLight ? mediaUrl(partner.content.logoLight) : undefined,
});

/** An id for a new partner from its name: lowercase Latin letters and digits joined by hyphens (Cyrillic is spelled in Latin). */
export function partnerIdFromName(name: string): string {
  const latin: Record<string, string> = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "j", з: "z", и: "i", й: "i", к: "k", л: "l", м: "m", н: "n", о: "o", ө: "u", п: "p", р: "r", с: "s", т: "t", у: "u", ү: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "sh", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya" };
  const slug = [...name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")].map((char) => latin[char] ?? char).join("")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
  return slug.length >= 2 ? slug : `partner-${crypto.randomUUID().slice(0, 8)}`;
}

// The names under the logos and what each partner does can be changed on the admin Text screen ("All other text").
registerUiText("partners", partners);
