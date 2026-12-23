// Which lists and sections an editor can reorder, and how a saved order is applied.
//
// Pure and dependency-free: the public pages, the admin API and the on-site editor all use it, and
// tests/layout-order.test.mjs covers it without a browser or a database.
//
// An order is a list of item ids for one "scope" (one list on one page). It only ever *arranges* what the
// page already renders: an id that no longer exists is ignored, and a new item the order has never heard of
// keeps its default place after the ones that are listed, so adding a card in code never breaks a saved order.

// The old home scopes (home.page, home.band, home.why, home.journeys, home.ways) had been hidden since the Figma redesign and were
// removed in December 2026. Saved rows for those scopes stay in the table and are ignored (isLayoutScope).
// home.sections (December 2026): the home page's sections below the hero and booking bar, which always stay at the top.
// home.destinations and home.stats: the cards of Popular Destinations and the figures band, built-in and added ones (lib/home-cards.ts).
// fleet.highlights: the facts of the home aircraft band (components/sections/FleetShowcase.tsx), built-in and added ones.
export const layoutScopes = ["services.cards", "home.sections", "home.destinations", "home.stats", "fleet.highlights"] as const;
export type LayoutScope = (typeof layoutScopes)[number];
export type LayoutOrders = Partial<Record<LayoutScope, string[]>>;

/** The home page's sections in the design's order (app/[locale]/page.tsx renders them in this order unless an editor arranged them). */
export const homeSectionIds = ["stats", "fleet", "destinations", "services", "helipads", "blog", "partners", "lounge", "merch", "weather"] as const;
export type HomeSectionId = (typeof homeSectionIds)[number];

/** Sections hidden until an editor shows them (website editor -> Sections). Nothing starts hidden. */
export const defaultHidden: LayoutOrders = {};

/** What is hidden in each list: an editor's choice where there is one (even "nothing"), otherwise the default. */
export function effectiveHidden(chosen: LayoutOrders): LayoutOrders {
  const result: LayoutOrders = {};
  for (const scope of layoutScopes) {
    const list = chosen[scope] ?? defaultHidden[scope];
    if (list?.length) result[scope] = list;
  }
  return result;
}

export const isLayoutScope = (value: unknown): value is LayoutScope =>
  typeof value === "string" && (layoutScopes as readonly string[]).includes(value);

/** Plain item ids only: they end up in the database and in HTML attributes. */
export const isItemId = (value: unknown): value is string => typeof value === "string" && /^[a-z0-9][a-z0-9-]{0,39}$/.test(value);

/** Keeps the first occurrence of each id and drops anything that is not a valid id. */
export function normalizeOrder(ids: readonly unknown[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of ids) {
    if (isItemId(id) && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

/**
 * The page's items in the saved order. Items the order does not list keep their default order and come
 * after the listed ones; ids in the order that match no item are ignored. Never changes `items`.
 */
export function applyOrder<T>(items: readonly T[], order: readonly string[] | undefined, idOf: (item: T) => string, hidden?: readonly string[]): T[] {
  // Items the editor hid are left out (an unknown id hides nothing). Without `hidden` every item is kept.
  if (hidden?.length) {
    const skip = new Set(hidden);
    items = items.filter((item) => !skip.has(idOf(item)));
  }
  if (!order?.length) return [...items];
  const rank = new Map(order.map((id, position) => [id, position]));
  const listed = items.filter((item) => rank.has(idOf(item))).sort((a, b) => rank.get(idOf(a))! - rank.get(idOf(b))!);
  const rest = items.filter((item) => !rank.has(idOf(item)));
  return [...listed, ...rest];
}

export const sameOrder = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && a.every((id, index) => id === b[index]);

/** Moves `id` to position `to` (clamped), leaving the others in their relative order. */
export function moveItem(ids: readonly string[], id: string, to: number): string[] {
  const from = ids.indexOf(id);
  if (from < 0) return [...ids];
  const next = ids.filter((item) => item !== id);
  next.splice(Math.max(0, Math.min(next.length, to)), 0, id);
  return next;
}
