import type { Locale } from "@/lib/i18n";

// Built-in text dictionaries that the admin Text screen can change string by string ("All other text"). Browser-safe and tiny: it
// imports no dictionary itself. Each dictionary module calls registerUiText() right after defining its dictionary, so the defaults
// are captured before anything changes them. applyUiText() then writes the saved wording (site_copy rows whose key starts with "ui")
// into the dictionary objects in place, and puts a default back when its saved wording is removed:
// - on the server, getSiteText() in lib/content.ts applies it for every page;
// - in the browser, components/UiTextScope.tsx applies the same rows from the public layout, before the page's components render.
// A dictionary that loads later (a lazy chunk) gets the latest saved wording as it registers.
//
// Keys: "ui" + the dictionary id + its path, letters and digits only (numbers in the path become "N<n>"), e.g. uiHeroBookingPax.
// Strings are found under { mn, en } pairs, at the top ({ mn: {...}, en: {...} }) or anywhere below ({ title: { mn, en } }).
// Functions (wording with numbers filled in) stay built in.

type Holder = Record<string | number, unknown>;
type Ref = { holder: Holder; key: string | number };
export type UiLeaf = { key: string; source: string; path: string[]; refs: Partial<Record<Locale, Ref>>; defaults: Record<Locale, string> };

const isObject = (value: unknown): value is Holder => typeof value === "object" && value !== null;
// Paths that hold links, file names, codes or numbers rather than wording. ("phone" and "email" are often field labels, "Утас",
// so they stay; actual numbers and addresses are left out of the admin list by lib/ui-text-catalog.ts.)
const notWording = /^(id|ids|href|url|src|image|img|images|icon|key|slug|kind|type|photo|photos|poster|video|lat|lng|code|partner|partners)$/i;

const segment = (part: string) => (/^\d+$/.test(part) ? `N${part}` : part.replace(/[^A-Za-z0-9]/g, "").replace(/^./, (c) => c.toUpperCase()));
export const uiTextKey = (source: string, path: string[]) => `ui${segment(source)}${path.map(segment).join("")}`;

function pairs(source: string, mn: Holder | undefined, en: Holder | undefined, keyMn: string | number, keyEn: string | number, path: string[], out: UiLeaf[]) {
  const a = mn?.[keyMn];
  const b = en?.[keyEn];
  if (typeof a === "string" || typeof b === "string") {
    out.push({
      key: uiTextKey(source, path), source, path,
      refs: { ...(typeof a === "string" && mn ? { mn: { holder: mn, key: keyMn } } : {}), ...(typeof b === "string" && en ? { en: { holder: en, key: keyEn } } : {}) },
      defaults: { mn: typeof a === "string" ? a : "", en: typeof b === "string" ? b : "" },
    });
    return;
  }
  if (!isObject(a) && !isObject(b)) return;
  const keys = new Set([...(isObject(a) ? Object.keys(a) : []), ...(isObject(b) ? Object.keys(b) : [])]);
  for (const key of keys) {
    if (notWording.test(key)) continue;
    pairs(source, isObject(a) ? a : undefined, isObject(b) ? b : undefined, key, key, [...path, key], out);
  }
}

function collect(source: string, node: unknown, path: string[], out: UiLeaf[]) {
  if (!isObject(node)) return;
  if ("mn" in node && "en" in node) { pairs(source, node, node, "mn", "en", path, out); return; }
  for (const key of Object.keys(node)) if (!notWording.test(key)) collect(source, node[key], [...path, key], out);
}

const sources = new Map<string, UiLeaf[]>();
const owners = new WeakMap<Holder, Map<string | number, string>>();
/** True when this source may write the string: nobody else holds it yet (or this source does, on re-registration). */
function claimed(ref: Ref, source: string) {
  let keys = owners.get(ref.holder);
  if (!keys) owners.set(ref.holder, (keys = new Map()));
  const owner = keys.get(ref.key);
  if (owner && owner !== source) return false;
  keys.set(ref.key, source);
  return true;
}
const saved: Partial<Record<Locale, Record<string, string>>> = {};

function write(leaves: UiLeaf[], locale: Locale, copy: Record<string, string>) {
  for (const leaf of leaves) {
    const ref = leaf.refs[locale];
    if (!ref) continue;
    const value = copy[leaf.key];
    const next = value && value.trim() ? value : leaf.defaults[locale];
    if (ref.holder[ref.key] !== next) ref.holder[ref.key] = next;
  }
}

/** Called once by each dictionary module, right after the dictionary. Registering the same id again (hot reload) replaces it. */
export function registerUiText(source: string, dictionary: object) {
  const found: UiLeaf[] = [];
  collect(source, dictionary, [], found);
  // A dictionary that reuses another one's object (i18n's `ui` is lib/ui-text.ts) leaves those strings to the first to register.
  const leaves = found.filter((leaf) => Object.values(leaf.refs).every((ref) => claimed(ref, source)));
  sources.set(source, leaves);
  for (const locale of ["mn", "en"] as const) { const copy = saved[locale]; if (copy) write(leaves, locale, copy); }
}

/** Puts the saved wording for a locale into every registered dictionary (and defaults back where nothing is saved). */
export function applyUiText(locale: Locale, copy: Record<string, string>) {
  saved[locale] = copy;
  for (const leaves of sources.values()) write(leaves, locale, copy);
}

/** Every registered string, in registration order. */
export const registeredUiText = (): UiLeaf[] => [...sources.values()].flat();
export const isUiTextKeyShape = (key: string) => /^ui[A-Z][A-Za-z0-9]*$/.test(key);
