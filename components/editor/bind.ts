import type { EditorField, EditorSlot } from "@/lib/editor-fields";
import { mediaUrl } from "@/lib/media";
import { mediaKeyFromUrl, photoSlotKeyForImage } from "@/lib/photos";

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
const HIT_PREFIX = "ajet";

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
      keys.sort((a, b) => {
        const rank = (key: string) => {
          const group = fieldsByKey.get(key)?.group;
          if (group === pageGroup) return 0;
          if (group === "record") return 1;
          if (group === "other") return 3;
          return 2;
        };
        return rank(a) - rank(b);
      });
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
  if (normalizeText(shownText(element)) !== normalizeText(own)) return "";
  return normalizeText(own);
}

/** The element's text without parts that are not its words: screen-reader-only and aria-hidden extras (a submit button's
 *  hidden "Sent" tick, an icon's label) would otherwise keep "Хүсэлт илгээх" from matching. */
function shownText(element: Element): string {
  let text = "";
  for (const node of Array.from(element.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE) text += node.nodeValue ?? "";
    else if (node instanceof Element && !node.matches(".sr-only, [aria-hidden='true']")) text += shownText(node);
  }
  return text;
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
    // A wording used by several fields ("Airbus EC145"): the page can name the one it renders with data-ajet-field.
    const prefer = element.getAttribute("data-ajet-field");
    element.setAttribute("data-ajet-key", prefer && keys.includes(prefer) ? prefer : keys[0]);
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
    const slot = byKey.get(video.getAttribute("data-slot") ?? "") ?? byPoster.get(video.getAttribute("poster") ?? "");
    if (!slot || video.hasAttribute("data-ajet-slot") || ignore(video)) continue;
    video.setAttribute("data-ajet-slot", slot.key);
    video.classList.add(PHOTO_CLASS);
    bound += 1;
  }
  return bound;
}

/** Give unassigned page photos stable slot keys, so the editor can bind them without page-specific wrappers. */
export function prepareUnassignedPhotos(root: HTMLElement): void {
  for (const element of root.querySelectorAll<HTMLImageElement | HTMLVideoElement>("img, video")) {
    if (element.hasAttribute("data-slot") || ignore(element)) continue;
    const source = element instanceof HTMLVideoElement ? element.getAttribute("poster") : element.getAttribute("src");
    const imageKey = source ? mediaKeyFromUrl(source, window.location.origin) : null;
    if (!imageKey) continue;
    element.setAttribute("data-slot", photoSlotKeyForImage(imageKey));
    element.setAttribute("data-image-key", imageKey);
    element.setAttribute("data-alt-mn", element instanceof HTMLImageElement ? element.alt : element.getAttribute("aria-label") ?? "");
    element.setAttribute("data-alt-en", element instanceof HTMLImageElement ? element.alt : element.getAttribute("aria-label") ?? "");
    const [x, y] = focalPoint(element instanceof HTMLImageElement || element instanceof HTMLVideoElement ? element.style.objectPosition : "");
    element.setAttribute("data-focal-x", String(x));
    element.setAttribute("data-focal-y", String(y));
  }
}

/** Read dynamically assigned slots before binding, preserving the visible image's saved focal point and alt text. */
export function discoverPhotoSlots(root: HTMLElement, known: readonly EditorSlot[]): EditorSlot[] {
  const keys = new Set(known.map((slot) => slot.key));
  const discovered: EditorSlot[] = [];
  for (const element of root.querySelectorAll<HTMLImageElement | HTMLVideoElement>("img[data-slot], video[data-slot]")) {
    const key = element.getAttribute("data-slot");
    const imageKey = element.getAttribute("data-image-key");
    if (!key || !imageKey || keys.has(key) || ignore(element)) continue;
    const [focalX, focalY] = focalPoint(`${element.getAttribute("data-focal-x") ?? "50"}% ${element.getAttribute("data-focal-y") ?? "50"}%`);
    const alt = element instanceof HTMLImageElement ? element.alt : element.getAttribute("aria-label") ?? "";
    discovered.push({
      key, label: alt || imageKey.split("/").pop() || key, imageKey, path: mediaUrl(imageKey), posterKey: null, posterPath: null,
      focalX, focalY, altMn: element.getAttribute("data-alt-mn") ?? alt,
      altEn: element.getAttribute("data-alt-en") ?? alt, creditText: "", creditUrl: "",
    });
    keys.add(key);
  }
  return discovered;
}

function focalPoint(position: string): [number, number] {
  const values = position.split(/\s+/).slice(0, 2).map((part) => {
    const number = Number.parseFloat(part);
    return Number.isFinite(number) ? Math.min(100, Math.max(0, number)) : 50;
  });
  return [values[0] ?? 50, values[1] ?? 50];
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

export function applyPhoto(slotKey: string, url: string, focalX: number, focalY: number, alt?: string): void {
  for (const element of document.querySelectorAll(`[data-ajet-slot="${CSS.escape(slotKey)}"]`)) {
    if (element instanceof HTMLImageElement) {
      element.src = url;
      element.removeAttribute("srcset");
      if (alt !== undefined) element.alt = alt;
    }
    if (element instanceof HTMLImageElement || element instanceof HTMLVideoElement) {
      if (element instanceof HTMLVideoElement) element.poster = url;
      element.style.objectPosition = `${focalX}% ${focalY}%`;
    }
  }
}
