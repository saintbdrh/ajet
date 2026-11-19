// What the on-site editor is allowed to change, described for the browser.
//
// The editor renders the real public page and binds each visible string to the CMS key it came
// from, so it needs the field list (label, current value, built-in default) for the active locale.
// This module is deliberately database-free: the layout already has getSiteText(locale) and passes
// the values in, exactly like the admin Text screen does.
import {
  cmsFields,
  type CmsGroup,
  type SiteText,
} from "@/lib/cms-fields";
import { cmsFieldText, cmsSectionText } from "@/lib/admin-dictionary";
import { sitemapPaths } from "@/lib/sitemap-paths";
import type { Locale } from "@/lib/i18n";

export type EditorField = {
  key: string;
  /** "Home · Heading", the same wording the admin Text screen uses. */
  label: string;
  group: CmsGroup;
  groupLabel: string;
  value: string;
  defaultValue: string;
  multiline: boolean;
};

export type EditorPage = { path: string; label: string; group: CmsGroup };

/** A photo slot with the URLs already resolved, so the browser can match the rendered <img>. */
export type EditorSlot = {
  key: string;
  imageKey: string;
  /** Resolved URL of imageKey, used to match the <img> the page rendered. */
  path: string;
  posterKey: string | null;
  posterPath: string | null;
  focalX: number;
  focalY: number;
  altMn: string;
  altEn: string;
  creditText: string;
  creditUrl: string;
};

/**
 * Which copy group belongs to which URL. Used to pick the right key when two fields share the
 * same visible text (for example "Fleet" in the navigation and a heading on the fleet page).
 */
export const editorPageGroups: Record<string, CmsGroup> = {
  "": "home",
  "/fleet": "fleet",
  "/services": "services",
  "/services/charter": "servicePages",
  "/services/catering": "servicePages",
  "/services/photography": "servicePages",
  "/services/transfers": "servicePages",
  "/airport-express": "airportExpress",
  "/helipads": "helipads",
  "/lounges": "lounges",
  "/careers": "careers",
  "/about": "about",
  "/safety": "safety",
  "/privacy": "footer",
  "/estimate": "planner",
  "/faq": "faq",
  "/quote": "request",
};

export function editorGroupForPath(path: string): CmsGroup | null {
  return editorPageGroups[path] ?? null;
}

/** The page switcher: every public page (the quote form included), labelled with its copy group. */
export function editorPages(locale: Locale): EditorPage[] {
  const paths = [...sitemapPaths, "/quote"] as string[];
  const groupOf = (path: string) => editorPageGroups[path] ?? "home";
  const counts = new Map<CmsGroup, number>();
  for (const path of paths) counts.set(groupOf(path), (counts.get(groupOf(path)) ?? 0) + 1);
  return paths.map((path) => {
    const group = groupOf(path);
    const base = cmsSectionText(locale, group);
    // Four service pages share one group; keep the path so they can be told apart in the menu.
    const label = (counts.get(group) ?? 0) > 1 && path ? `${base} — ${path.split("/").pop()}` : base;
    return { path, label, group };
  });
}

export function editorFields(locale: Locale, text: SiteText): EditorField[] {
  return cmsFields.map((field) => ({
    key: field.key,
    label: `${cmsSectionText(locale, field.group)} · ${cmsFieldText(locale, field)}`,
    group: field.group,
    groupLabel: cmsSectionText(locale, field.group),
    value: text[field.key] ?? "",
    defaultValue: field.defaults[locale],
    multiline: Boolean(field.multiline),
  }));
}
