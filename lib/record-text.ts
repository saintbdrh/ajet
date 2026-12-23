// Which wording of a database record the on-site editor can change, named by a path (browser-safe, no database).
//
// A path points at a { mn, en } text inside a record: "tagline", "facts.0.value", "groups.1.items.3", "details.paragraphs.0".
// "#N" after it means paragraph N of that text (paragraphs are split by a blank line, lib/blog-types.ts), because pop-ups and cards
// show a long text as separate paragraphs and the editor binds each one. lib/editor-fields.ts lists the paths for the editor;
// app/api/admin/inline-text/route.ts writes them back with setLocalized().
import { paragraphs } from "@/lib/blog-types";
import type { Locale, TextLocale } from "@/lib/i18n";


type L = { mn: string; en: string };

/** Every { mn, en } wording a service shows on the site (its tile, pop-up and own page). */
export const SERVICE_TEXT_PATH = /^(title|tagline|body|note|facts\.\d{1,2}\.(label|value)|groups\.\d{1,2}\.label|groups\.\d{1,2}\.items\.\d{1,2}|details\.(heading|listTitle|partnerAbout)|details\.paragraphs\.\d{1,2}|details\.list\.\d{1,2})(#\d{1,2})?$/;
/** A card staff added to the home page: a figure (value, label) or a destination panel (title, body). */
export const CARD_TEXT_PATH = /^(value|label|title|body)(#\d{1,2})?$/;
/** A blog post's title or body. */
export const BLOG_TEXT_PATH = /^(title|body)(#\d{1,2})?$/;

export function splitPath(path: string): { segments: string[]; paragraph: number | null } {
  const [base, paragraph] = path.split("#");
  return { segments: base.split("."), paragraph: paragraph === undefined ? null : Number(paragraph) };
}

/** `text` with paragraph `index` replaced (the whole text when `index` is null); null when there is no such paragraph. */
export function replaceParagraph(text: string, index: number | null, value: string): string | null {
  if (index === null) return value;
  const parts = paragraphs(text);
  if (index >= parts.length) return null;
  parts[index] = value.trim();
  return parts.join("\n\n");
}

const isLocalized = (value: unknown): value is L =>
  typeof value === "object" && value !== null && typeof (value as L).mn === "string" && typeof (value as L).en === "string";

/** A copy of `root` with the wording at `path` changed in one language; null when the path does not lead to a { mn, en } text. */
export function setLocalized<T>(root: T, path: string, locale: TextLocale, value: string): T | null {
  const { segments, paragraph } = splitPath(path);
  const copy = structuredClone(root) as unknown;
  let parent: unknown = copy;
  for (const segment of segments.slice(0, -1)) {
    if (typeof parent !== "object" || parent === null) return null;
    parent = (parent as Record<string, unknown>)[segment];
  }
  if (typeof parent !== "object" || parent === null) return null;
  const target = (parent as Record<string, unknown>)[segments.at(-1)!];
  if (!isLocalized(target)) return null;
  const next = replaceParagraph(target[locale], paragraph, value);
  if (next === null) return null;
  target[locale] = next;
  return copy as T;
}

/** Every wording of a service with its path, in the order the service's page shows them (missing ones are left out). */
export function serviceTexts(service: {
  title: L; tagline?: L; body?: L; note?: L; facts?: { label: L; value: L }[]; groups?: { label: L; items: L[] }[];
  details?: { heading?: L; paragraphs?: L[]; listTitle?: L; list?: L[]; partnerAbout?: L };
}): [string, L][] {
  const out: [string, L][] = [];
  const add = (path: string, text: L | undefined) => { if (text && (text.mn || text.en)) out.push([path, text]); };
  add("title", service.title);
  add("tagline", service.tagline);
  add("body", service.body);
  add("note", service.note);
  (service.facts ?? []).forEach((fact, index) => { add(`facts.${index}.label`, fact.label); add(`facts.${index}.value`, fact.value); });
  (service.groups ?? []).forEach((group, index) => {
    add(`groups.${index}.label`, group.label);
    group.items.forEach((item, at) => add(`groups.${index}.items.${at}`, item));
  });
  const details = service.details;
  add("details.heading", details?.heading);
  (details?.paragraphs ?? []).forEach((text, index) => add(`details.paragraphs.${index}`, text));
  add("details.listTitle", details?.listTitle);
  (details?.list ?? []).forEach((text, index) => add(`details.list.${index}`, text));
  add("details.partnerAbout", details?.partnerAbout);
  return out;
}

/** The text itself and, when it has several paragraphs, each paragraph: [path suffix, text]. */
export function withParagraphs(text: string): [string, string][] {
  const parts = paragraphs(text);
  return parts.length > 1 ? [["", text], ...parts.map((part, index): [string, string] => [`#${index}`, part])] : [["", text]];
}
