// Cards staff add to the home page from the website editor (browser-safe: shapes and input checks only; the database side is
// lib/home-cards-store.ts, table home_cards, migration 0058).
//
// Three lists take new cards: Popular Destinations (a panel with a photo, a title, text and a link, in the design of the built-in
// panels), the figures band and the aircraft band's facts (each a number and its caption). The built-in cards stay in code; a card's place and shown/hidden state are
// the list's order in layout_orders (home.destinations, home.stats, fleet.highlights), so built-in and added cards are arranged together.
import { z } from "zod";
import { STATIC_IMAGE_PATTERN, UPLOAD_KEY_PATTERN } from "@/lib/media";

export const homeCardLists = ["destinations", "stats", "highlights"] as const;
export type HomeCardList = (typeof homeCardLists)[number];

/** The layout scope that orders each list (lib/layout-order.ts). */
export const homeCardScope = { destinations: "home.destinations", stats: "home.stats", highlights: "fleet.highlights" } as const satisfies Record<HomeCardList, string>;

/** Ids of added cards: "card-" and random letters, so they never meet a built-in card's id and fit the saved-order rules. */
export const isHomeCardId = (value: unknown): value is string => typeof value === "string" && /^card-[a-z0-9]{6,24}$/.test(value);
export const newHomeCardId = () => `card-${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;

const text = (max: number) => z.string().trim().max(max);
const both = (max: number) => z.object({ mn: text(max).min(1, "Write it in both languages."), en: text(max).min(1, "Write it in both languages.") });
const optional = (max: number) => z.object({ mn: text(max), en: text(max) });
/** A built-in /img/ file or an upload (the API also checks the upload finished, lib/media-assets.ts). */
const photoKey = z.string().trim().max(300).refine((key) => STATIC_IMAGE_PATTERN.test(key) || UPLOAD_KEY_PATTERN.test(key), "Choose a photo that finished uploading.");
/** A page of this site ("/mn/estimate", "#contact") or an https address; empty: the pop-up has no button. */
const link = z.string().trim().max(300).refine((value) => value === "" || /^\/[^\s]*$/.test(value) || /^#[a-z0-9-]+$/.test(value) || /^https:\/\/[^\s]+$/.test(value),
  "Use a page of this site (starting with /) or an https address.");

export const destinationCardSchema = z.object({
  title: both(120),
  body: both(1500),
  imageKey: photoKey,
  focalX: z.number().int().min(0).max(100),
  focalY: z.number().int().min(0).max(100),
  alt: optional(300),
  href: link,
});
export type DestinationCard = z.infer<typeof destinationCardSchema>;

export const statCardSchema = z.object({
  /** The figure as shown, for example "12" or "2 000+": the same in both languages. */
  value: text(24).min(1, "Write the figure."),
  label: both(80),
});
export type StatCard = z.infer<typeof statCardSchema>;

export const homeCardSchemas = { destinations: destinationCardSchema, stats: statCardSchema, highlights: statCardSchema } as const;
export type HomeCardContent = { destinations: DestinationCard; stats: StatCard; highlights: StatCard };

export type HomeCard<L extends HomeCardList = HomeCardList> = { id: string; list: L; content: HomeCardContent[L]; updatedBy: string; updatedAt: string };

export const blankHomeCard: { [L in HomeCardList]: HomeCardContent[L] } = {
  destinations: { title: { mn: "", en: "" }, body: { mn: "", en: "" }, imageKey: "", focalX: 50, focalY: 50, alt: { mn: "", en: "" }, href: "" },
  stats: { value: "", label: { mn: "", en: "" } },
  highlights: { value: "", label: { mn: "", en: "" } },
};

/** The list a layout scope adds cards to, if it takes added cards. */
export const homeCardListOf = (scope: string): HomeCardList | undefined =>
  homeCardLists.find((list) => homeCardScope[list] === scope);
