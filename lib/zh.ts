import { zhPhrases } from "@/lib/zh-phrases";

// Chinese (Simplified) for the public site, /zh (client, 23 December 2026).
//
// Everything the staff write is stored in Mongolian and English only: the database's { mn, en } fields, the admin Text screen and
// the website editor. Chinese pages show the Chinese of the *English* text, looked up in one phrase list (lib/zh-phrases.ts, English
// → Chinese). Text with no entry there, such as a post the staff wrote or rewrote in admin, is shown in English rather than missing,
// so a new or edited English sentence never breaks a Chinese page; it only needs its line added to the list.
// Browser-safe: no server imports.

export type ZhLocale = "mn" | "en" | "zh";
type Pair = { mn: string; en: string };

let lowerCase: Map<string, string> | null = null;
const byLowerCase = () => (lowerCase ??= new Map(Object.entries(zhPhrases).map(([english, chinese]) => [english.toLowerCase(), chinese])));

/** The Chinese for an English text, or the English itself when the list has no entry. */
export function zhOf(english: string): string {
  if (Object.hasOwn(zhPhrases, english)) return zhPhrases[english];
  const trimmed = english.trim();
  if (Object.hasOwn(zhPhrases, trimmed)) return zhPhrases[trimmed];
  // Staff often change only the capital letters of a saved English text ("Ulaanbaatar from above"); that keeps its Chinese.
  const folded = byLowerCase().get(trimmed.toLowerCase());
  if (folded !== undefined) return folded;
  // A text of several paragraphs is looked up paragraph by paragraph, so an edit to one paragraph leaves the others in Chinese.
  if (/\n\s*\n/.test(trimmed)) return trimmed.split(/\n\s*\n/).map((paragraph) => zhOf(paragraph)).join("\n\n");
  // scripts/zh-missing.mjs collects the English that has no Chinese yet.
  (globalThis as { __zhMissing?: Set<string> }).__zhMissing?.add(trimmed);
  return english;
}

/** True when the phrase list has this English text. */
export const hasZh = (english: string) =>
  Object.hasOwn(zhPhrases, english) || Object.hasOwn(zhPhrases, english.trim()) || byLowerCase().has(english.trim().toLowerCase());

/** Chinese for an editable text: of the saved English wording when the list has it, else of the built-in English, else the saved
 *  (or built-in) English as it is. */
export function zhField(savedEnglish: string | undefined, builtInEnglish: string): string {
  if (savedEnglish && hasZh(savedEnglish)) return zhOf(savedEnglish);
  if (hasZh(builtInEnglish)) return zhOf(builtInEnglish);
  return savedEnglish ?? builtInEnglish;
}

/** The text of a stored { mn, en } field in the page's language: Chinese pages take the Chinese of the English. */
export function loc(field: Pair | null | undefined, locale: ZhLocale): string {
  if (!field) return "";
  return locale === "zh" ? zhOf(field.en) : field[locale];
}

/** A long text (a post, a description) in the page's language. Chinese is looked up whole, then paragraph by paragraph, so a post
 *  the staff changed in one paragraph keeps the others in Chinese. */
export function zhBody(mn: string, en: string, locale: ZhLocale): string {
  if (locale !== "zh") return locale === "mn" ? mn : en;
  return zhOf(en);
}

type Fn = (...args: never[]) => unknown;
const isPlain = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;

/** A deep copy of an English dictionary with every string put into Chinese. Wording built by a function (numbers filled in) has
 *  its own Chinese function in `overrides`; one without an override keeps the English function's output, looked up whole. */
export function zhDeep<T>(english: T, overrides?: DeepPartial<T>): T {
  const walk = (value: unknown, over: unknown): unknown => {
    if (over !== undefined && (typeof over !== "object" || over === null || Array.isArray(over) && !Array.isArray(value))) return over;
    if (typeof value === "string") return zhOf(value);
    if (typeof value === "function") {
      if (typeof over === "function") return over;
      const fn = value as Fn;
      return (...args: never[]) => { const out = fn(...args); return typeof out === "string" ? zhOf(out) : out; };
    }
    if (Array.isArray(value)) return value.map((item, index) => walk(item, Array.isArray(over) ? over[index] : undefined));
    if (isPlain(value)) {
      const out: Record<string, unknown> = {};
      const o = isPlain(over) ? over : {};
      for (const key of Object.keys(value)) out[key] = walk(value[key], o[key]);
      return out;
    }
    return value;
  };
  return walk(english, overrides) as T;
}

type DeepPartial<T> = T extends (...args: never[]) => unknown ? T
  : T extends readonly unknown[] ? { [K in keyof T]?: DeepPartial<T[K]> }
  : T extends object ? { [K in keyof T]?: DeepPartial<T[K]> } : T;

/** Gives a { mn, en } dictionary its Chinese: zh is the English, put into Chinese. */
export function withZh<D extends { mn: unknown; en: unknown }>(dict: D, overrides?: DeepPartial<D["en"]>): D & { zh: D["en"] } {
  return Object.assign(dict, { zh: zhDeep(dict.en, overrides) }) as D & { zh: D["en"] };
}
