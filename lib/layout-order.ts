// Which lists and sections an editor can reorder, and how a saved order is applied.
//
// Pure and dependency-free: the public pages, the admin API and the on-site editor all use it, and
// tests/layout-order.test.mjs covers it without a browser or a database.
//
// An order is a list of item ids for one "scope" (one list on one page). It only ever *arranges* what the
// page already renders: an id that no longer exists is ignored, and a new item the order has never heard of
// keeps its default place after the ones that are listed, so adding a card in code never breaks a saved order.

export const layoutScopes = ["home.page", "home.band", "home.why", "home.journeys", "home.ways", "services.cards"] as const;
export type LayoutScope = (typeof layoutScopes)[number];
export type LayoutOrders = Partial<Record<LayoutScope, string[]>>;

/**
 * Sections hidden until an editor shows them (website editor -> Sections). The home page shows the designer's Figma sections;
 * what the design does not have (the how-it-works steps, the popular-tours cards, the audience paths and the closing call) starts
 * hidden and is one tick away. The reorganized home page (hero, animated numbers, Charter Services, About us, Fleet, Shop, Lounge) starts with
 * the earlier Figma sections hidden too: the Airbus EC145 band, the band (why, more, journeys, ways), the hangar band and the helipads.
 */
export const defaultHidden: LayoutOrders = {
  "home.page": ["care", "aircraft", "band", "plan", "sites", "tours", "audience", "closing"],
  "home.band": ["why", "signature"],
};

/**
 * The home page in the designer's Figma order ("Desktop - 10"): the Airbus EC145 band, then Why choose us, More than the flight,
 * the journeys and Six ways (the band), the hangar photo (plan), and the helipads (sites). Sections not listed keep their place after
 * these. An order an editor saved always wins.
 */
export const defaultOrder: LayoutOrders = {
  "home.page": ["aircraft", "band", "plan", "sites"],
};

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
