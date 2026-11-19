import type { EditorField, EditorSlot } from "@/lib/editor-fields";

/**
 * Binding the live page to CMS keys.
 *
 * The public pages render copy from getSiteText(locale) verbatim, so in edit mode an element whose
 * visible text equals a field's current value can be tied back to that key. This keeps the public
 * components untouched: nothing in the markup changes for visitors, and no `data-` hooks have to be
 * maintained in nineteen page files.
 *
 * Only an *attribute* and a class are added to an element, never a wrapper: replacing React's text
 * nodes with spans makes React's later updates throw "the node to be removed is not a child of this
 * node" (the header menu, the aircraft slider and the scroll reveals all re-render on their own).
 *
 * When two fields share the same text ("Fleet" in the navigation and a heading, for example) the
 * field that belongs to the current page is offered first; the editor lets you pick the other.
 */
export const TEXT_CLASS = "ajet-edit-text";
export const INPUT_CLASS = "ajet-edit-input";
export const PHOTO_CLASS = "ajet-edit-photo";
export const HIT_PREFIX = "ajet";

const SKIP_TAGS = new Set([
  "HTML", "BODY", "SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "OPTION", "SELECT", "PRE", "CODE",
  "IFRAME", "SVG", "PATH", "IMG", "VIDEO", "CANVAS",
]);

/** Case-sensitive whitespace-collapsed comparison so HTML reflow does not hide a match. */
export function normalizeText(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

/** Visible text → the CMS keys that currently render it, most likely key first. */
export function buildTextIndex(fields: EditorField[], pageGroup: string | null): Map<string, string[]> {
  const index = new Map<string, string[]>();
  for (const field of fields) {
    const value = normalizeText(field.value);
    if (!value) continue;
    const keys = index.get(value) ?? [];
    if (!keys.includes(field.key)) keys.push(field.key);
    index.set(value, keys);
  }
  if (pageGroup) {
    const fieldsByKey = new Map(fields.map((field) => [field.key, field]));
    for (const keys of index.values()) {
      keys.sort((a, b) => Number(fieldsByKey.get(b)?.group === pageGroup) - Number(fieldsByKey.get(a)?.group === pageGroup));
    }
  }
  return index;
}

const ignore = (element: Element | null): boolean =>
  Boolean(element?.closest(`[data-${HIT_PREFIX}-ui], .${TEXT_CLASS}, .${INPUT_CLASS}, .sr-only`));

/**
 * The element's own text: its direct text children, as long as its child elements add no text of
 * their own. That matches `<h1>{cms.title}</h1>` and `<span><i/>{cms.label}</span>` while skipping
 * wrapper divs whose text all belongs to nested elements.
 */
function ownText(element: Element): string {
  let own = "";
  for (const node of Array.from(element.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE) own += node.nodeValue ?? "";
  }
  if (!own.trim()) return "";
  if (normalizeText(element.textContent ?? "") !== normalizeText(own)) return "";
  return normalizeText(own);
}

/** Marks every element that renders a CMS string. Returns how many are now editable. */
export function bindText(root: HTMLElement, index: Map<string, string[]>): number {
  let bound = 0;
  for (const element of root.querySelectorAll<HTMLElement>("*")) {
    if (element.hasAttribute("data-ajet-key")) continue;
    if (SKIP_TAGS.has(element.tagName) || ignore(element)) continue;
    // `parentElement.closest` starts at the parent, so a bound ancestor is caught here.
    if (element.parentElement && element.parentElement.closest(`.${TEXT_CLASS}`)) continue;
    const keys = index.get(ownText(element));
    if (!keys?.length) continue;
    element.classList.add(TEXT_CLASS);
    element.setAttribute("data-ajet-key", keys[0]);
    bound += 1;
  }
  return bound;
}

/** Form fields are invisible to the text match, so match their placeholder instead. */
export function bindInputs(root: HTMLElement, index: Map<string, string[]>): number {
  let bound = 0;
  for (const element of root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input[placeholder], textarea[placeholder]")) {
    if (element.hasAttribute("data-ajet-key") || ignore(element)) continue;
    const keys = index.get(normalizeText(element.getAttribute("placeholder") ?? ""));
    if (!keys?.length) continue;
    element.setAttribute("data-ajet-key", keys[0]);
    element.classList.add(INPUT_CLASS);
    bound += 1;
  }
  return bound;
}

/** Images and video posters are matched by the URL the page rendered for a media slot. */
export function bindPhotos(root: HTMLElement, slots: EditorSlot[]): number {
  // Matching by file path is only for the original ten slots (their pages carry no data-slot). Newer slots can share a
  // file, so they are found by data-slot only.
  const byPath = new Map(slots.filter((slot) => /^(hero|membership|corporate|journey-0\d)$/.test(slot.key)).map((slot) => [slot.path, slot]));
  const byPoster = new Map(slots.filter((slot) => slot.posterPath).map((slot) => [slot.posterPath!, slot]));
  let bound = 0;
  const byKey = new Map(slots.map((slot) => [slot.key, slot]));
  for (const image of root.querySelectorAll("img")) {
    // Pages mark the photos of editable slots with data-slot; older markup is matched by file path.
    const slot = byKey.get(image.getAttribute("data-slot") ?? "") ?? byPath.get(image.getAttribute("src") ?? "");
    if (!slot || image.hasAttribute("data-ajet-slot") || ignore(image)) continue;
    image.setAttribute("data-ajet-slot", slot.key);
    image.classList.add(PHOTO_CLASS);
    bound += 1;
  }
  for (const video of root.querySelectorAll("video")) {
    const slot = byPoster.get(video.getAttribute("poster") ?? "");
    if (!slot || video.hasAttribute("data-ajet-slot") || ignore(video)) continue;
    video.setAttribute("data-ajet-slot", slot.key);
    video.classList.add(PHOTO_CLASS);
    bound += 1;
  }
  return bound;
}

/**
 * Rewrites every element bound to a key after a save, so the page shows the new value at once.
 * Only the text nodes are touched, so an icon inside the same element survives.
 */
export function applyText(key: string, value: string): void {
  for (const element of document.querySelectorAll(`[data-ajet-key="${CSS.escape(key)}"]`)) {
    if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
      element.placeholder = value;
      continue;
    }
    const texts = Array.from(element.childNodes).filter((node) => node instanceof Text);
    if (!texts.length) {
      if (element.textContent !== value) element.textContent = value;
      continue;
    }
    // Only write when something differs: the editor repaints on every DOM change it observes, and writing
    // an identical value would itself be a DOM change.
    if (texts[0].nodeValue !== value) texts[0].nodeValue = value;
    for (const extra of texts.slice(1)) if (extra.nodeValue) extra.nodeValue = "";
  }
}

export function applyPhoto(slotKey: string, url: string, focalX: number, focalY: number): void {
  for (const element of document.querySelectorAll(`[data-ajet-slot="${CSS.escape(slotKey)}"]`)) {
    if (element instanceof HTMLImageElement) element.src = url;
    if (element instanceof HTMLImageElement || element instanceof HTMLVideoElement) {
      element.style.objectPosition = `${focalX}% ${focalY}%`;
    }
  }
}
