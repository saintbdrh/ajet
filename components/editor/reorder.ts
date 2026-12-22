// DOM helpers for arranging cards and sections on the page (browser only; the order logic is lib/layout-order.ts).
//
// The server renders each list in its saved order and marks it `data-ajet-list="<scope>"` with its items
// marked `data-ajet-item="<id>"`. The editor never moves those elements (React owns them): it previews a
// new order with the CSS `order` property and, on Publish, saves the order so the server renders it.

const LIST = "[data-ajet-list]";
const ITEM = "[data-ajet-item]";

/** Every arrangeable list on the page, by scope. */
export function listsOnPage(root: ParentNode = document): Map<string, HTMLElement> {
  const lists = new Map<string, HTMLElement>();
  for (const element of root.querySelectorAll<HTMLElement>(LIST)) {
    const scope = element.getAttribute("data-ajet-list");
    if (scope) lists.set(scope, element);
  }
  return lists;
}

/** The items that belong to this list itself, not to a list nested inside one of its items. */
export function itemsOf(list: HTMLElement): HTMLElement[] {
  return Array.from(list.querySelectorAll<HTMLElement>(ITEM)).filter((item) => item.parentElement?.closest(LIST) === list);
}

/** The order the page was rendered in (the saved order). */
export function readOrders(): Record<string, string[]> {
  const orders: Record<string, string[]> = {};
  for (const [scope, list] of listsOnPage()) {
    orders[scope] = itemsOf(list).map((item) => item.getAttribute("data-ajet-item") ?? "").filter(Boolean);
  }
  return orders;
}

/** Previews `orders` on the page. Items an order does not mention keep their place after the listed ones. */
export function paintOrders(orders: Record<string, string[]>): void {
  for (const [scope, list] of listsOnPage()) {
    const order = orders[scope] ?? [];
    list.setAttribute("data-ajet-arranging", "true");
    for (const item of itemsOf(list)) {
      const position = order.indexOf(item.getAttribute("data-ajet-item") ?? "");
      item.style.order = String(position < 0 ? order.length + 1 : position);
    }
  }
}

export function clearOrders(): void {
  for (const [, list] of listsOnPage()) {
    list.removeAttribute("data-ajet-arranging");
    for (const item of itemsOf(list)) item.style.removeProperty("order");
  }
}

/** A readable name for an item: its heading, else the label of its own section (the home page figures have no heading), else its id. */
export function itemLabel(scope: string, id: string): string {
  const list = listsOnPage().get(scope);
  const item = list ? itemsOf(list).find((element) => element.getAttribute("data-ajet-item") === id) : undefined;
  const heading = (item?.getAttribute("data-ajet-label") ?? item?.querySelector("h1, h2, h3, h4")?.textContent ?? item?.querySelector(":scope > [aria-label]")?.getAttribute("aria-label"))?.replace(/\s+/g, " ").trim();
  return heading ? (heading.length > 48 ? `${heading.slice(0, 47)}…` : heading) : id;
}
