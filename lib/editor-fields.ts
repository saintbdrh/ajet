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
import type { TextLocale } from "@/lib/i18n";
import { uiTextFields, uiTextSection } from "@/lib/ui-text-catalog";
import type { Aircraft, Destination } from "@/lib/content";
import type { CharterService } from "@/lib/charter-services";
import type { AdminPlace } from "@/lib/routes";
import type { HomeCard, HomeCardList } from "@/lib/home-cards";
import type { PublicBlogPost } from "@/lib/blog-types";
import { companyVoice } from "@/lib/company-voice";
import { serviceTexts, withParagraphs } from "@/lib/record-text";

export type EditorField = {
  key: string;
  /** "Home · Heading", the same wording the admin Text screen uses. */
  label: string;
  /** "other" for the strings of "All other text" (lib/ui-text-catalog.ts): every other piece of wording on the site. */
  group: CmsGroup | "other" | "record";
  groupLabel: string;
  value: string;
  defaultValue: string;
  multiline: boolean;
  record?: InlineTextTarget;
};

/** `path`: which wording of the record (lib/record-text.ts); a service without one means its title. */
export type InlineTextTarget =
  | { type: "service"; id: string; locale: TextLocale; path?: string }
  | { type: "card"; id: string; path: string; locale?: TextLocale }
  | { type: "blog"; id: string; locale: TextLocale; path: string }
  | { type: "aircraft"; id: string }
  | { type: "destination"; id: string; locale: TextLocale }
  | { type: "route-place"; id: string; locale: TextLocale };

export type EditorPage = { path: string; label: string; group: CmsGroup };

/** A photo slot with the URLs already resolved, so the browser can match the rendered <img>. */
export type EditorSlot = {
  key: string;
  label?: string;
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
  "/helipads": "helipads",
  "/work": "careers",
  "/lounge": "lounges",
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
export function editorPages(locale: TextLocale): EditorPage[] {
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

export function editorFields(locale: TextLocale, text: SiteText): EditorField[] {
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

/**
 * Every other string on the site ("All other text" on the Text screen), so the on-site editor can bind and change any
 * wording, not only the named fields. `saved` is the locale's ui* rows (getUiCopy). Listed after the named fields, so a
 * named field wins when both show the same text.
 */
export function editorUiFields(locale: TextLocale, saved: Record<string, string>): EditorField[] {
  return uiTextFields
    .filter((field) => field.languages.includes(locale) && field.defaults[locale].trim())
    .map((field) => {
      const section = uiTextSection(locale, field.source);
      const original = field.defaults[locale];
      return {
        key: field.key,
        label: `${section} · ${original.length > 60 ? `${original.slice(0, 60)}…` : original}`,
        group: "other" as const,
        groupLabel: section,
        value: saved[field.key]?.trim() ? saved[field.key] : original,
        defaultValue: original,
        multiline: field.multiline,
      };
    });
}

/** Wording rendered from public records (services, aircraft, destinations, places, added home cards, blog posts), which must be saved
 *  back to the same records as their admin screens. */
export function editorRecordFields(
  locale: TextLocale,
  services: readonly (Pick<CharterService, "id" | "title"> & Partial<Pick<CharterService, "tagline" | "body" | "note" | "facts" | "groups" | "details">>)[],
  aircraft: readonly Pick<Aircraft, "id" | "name">[],
  destinations: readonly Pick<Destination, "id" | "name">[],
  places: readonly Pick<AdminPlace, "id" | "nameMn" | "nameEn" | "isPublished">[],
  cards: readonly HomeCard<HomeCardList>[] = [],
  posts: readonly Pick<PublicBlogPost, "id" | "title" | "body">[] = [],
): EditorField[] {
  const section = locale === "mn" ? "Өгөгдлийн сан" : "Database content";
  const field = (target: InlineTextTarget, key: string, label: string, value: string, multiline = false): EditorField => ({
    key,
    label: `${section} · ${label}`,
    group: "record",
    groupLabel: section,
    value,
    defaultValue: value,
    multiline,
    record: target,
  });
  // A long text gives a field for itself and one for each paragraph (pop-ups show paragraphs one by one), and the home page cards tell
  // some texts in the company's voice (lib/company-voice.ts), so that wording gets a field too: whichever the page shows is bound.
  const texts = (base: string, text: string, make: (suffix: string, key: string, value: string, multiline: boolean) => EditorField): EditorField[] =>
    !text.trim() ? [] : withParagraphs(text).flatMap(([suffix, value]) => {
      const multiline = suffix === "" && value.includes("\n");
      const voiced = companyVoice(value, locale);
      return [make(suffix, `${base}${suffix}`, value, multiline), ...(voiced !== value ? [make(suffix, `${base}${suffix}~voice`, voiced, multiline)] : [])];
    });
  const serviceWord = locale === "mn" ? "үйлчилгээ" : "service";
  const cardWord = locale === "mn" ? "нэмсэн карт" : "added card";
  const postWord = locale === "mn" ? "мэдээ" : "post";
  return [
    ...services.flatMap((service) => serviceTexts(service).flatMap(([path, value]) => texts(
      path === "title" ? `db:service:${service.id}:title:${locale}` : `db:service:${service.id}:${path}:${locale}`,
      value[locale] ?? "",
      (suffix, key, text, multiline) => field(
        path === "title" && !suffix ? { type: "service", id: service.id, locale } : { type: "service", id: service.id, locale, path: `${path}${suffix}` },
        key, `${service.id} · ${path === "title" ? (locale === "mn" ? "үйлчилгээний нэр" : "service name") : `${serviceWord} ${path}${suffix}`}`, text, multiline,
      ),
    ))),
    ...aircraft.map((item) => field(
      { type: "aircraft", id: item.id },
      `db:aircraft:${item.id}:name`,
      `${item.id} · ${locale === "mn" ? "нисэх аппаратын нэр" : "aircraft name"}`,
      item.name,
    )),
    ...destinations.map((item) => field(
      { type: "destination", id: item.id, locale },
      `db:destination:${item.id}:name:${locale}`,
      `${item.id} · ${locale === "mn" ? "чиглэлийн нэр" : "destination name"}`,
      item.name[locale],
    )),
    ...places.filter((item) => item.isPublished).map((item) => field(
      { type: "route-place", id: item.id, locale },
      `db:route-place:${item.id}:name:${locale}`,
      `${item.id} · ${locale === "mn" ? "буух цэг / газрын нэр" : "landing site / place name"}`,
      locale === "mn" ? item.nameMn : item.nameEn,
    )),
    ...cards.flatMap((card) => {
      const content = card.content as { value?: string; label?: { mn: string; en: string }; title?: { mn: string; en: string }; body?: { mn: string; en: string } };
      const out: EditorField[] = [];
      if (typeof content.value === "string") out.push(field({ type: "card", id: card.id, path: "value" }, `db:card:${card.id}:value`, `${cardWord} · ${card.list}`, content.value));
      for (const name of ["label", "title", "body"] as const) {
        const text = content[name]?.[locale];
        if (text) out.push(...texts(`db:card:${card.id}:${name}:${locale}`, text, (suffix, key, value, multiline) =>
          field({ type: "card", id: card.id, path: `${name}${suffix}`, locale }, key, `${cardWord} · ${card.list} ${name}${suffix}`, value, multiline)));
      }
      return out;
    }),
    ...posts.flatMap((post) => [
      field({ type: "blog", id: post.id, locale, path: "title" }, `db:blog:${post.id}:title:${locale}`, `${postWord} · ${post.title}`, post.title),
      ...texts(`db:blog:${post.id}:body:${locale}`, post.body, (suffix, key, value, multiline) =>
        field({ type: "blog", id: post.id, locale, path: `body${suffix}` }, key, `${postWord} · ${post.title} ${suffix || "body"}`, value, multiline)),
    ]),
  ];
}
