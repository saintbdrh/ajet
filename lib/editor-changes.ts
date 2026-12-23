// The on-site editor's draft: edits made on the page that are not published yet.
//
// Pure and dependency-free so it can be tested without a browser (tests/editor-changes.test.mjs).
// components/editor/SiteEditor.tsx owns one `Changes` value and one `History`, paints it onto the page,
// and sends it to the admin APIs when the editor presses Publish.

import { elementStyleKey, normalizeElementStyle, type ElementStyle } from "@/lib/element-styles";

export type PhotoValue = { imageKey: string; focalX: number; focalY: number; altMn: string; altEn: string };
export type StyleChange = { page: string; target: string; style: ElementStyle | null };

export type Changes = {
  /** CMS key to new text. `null` means "go back to the built-in text" (the saved override is removed). */
  text: Record<string, string | null>;
  /** Media slot key to its new photo, focal point and alternative texts. */
  photos: Record<string, PhotoValue>;
  /** List scope (see lib/layout-order.ts) to the item ids in their new order; only lists that differ from what is saved. */
  order: Record<string, string[]>;
  /** Per-page element adjustments, staged for the same review, undo and publish flow as content. */
  styles: Record<string, StyleChange>;
  /** List scope to every item id visitors will not see; only lists that differ from what is saved. Optional in older drafts. */
  hidden?: Record<string, string[]>;
};

export const emptyChanges: Changes = { text: {}, photos: {}, order: {}, styles: {}, hidden: {} };

export const countChanges = (changes: Changes): number =>
  Object.keys(changes.text).length + Object.keys(changes.photos).length + Object.keys(changes.order).length + Object.keys(changes.styles).length
  + Object.keys(changes.hidden ?? {}).length;

export const samePhoto = (a: PhotoValue, b: PhotoValue): boolean =>
  a.imageKey === b.imageKey && a.focalX === b.focalX && a.focalY === b.focalY && a.altMn === b.altMn && a.altEn === b.altEn;

/** What a text shows now: the draft if there is one, otherwise what is saved. */
export function effectiveText(changes: Changes, key: string, saved: string, defaultValue: string): string {
  if (!(key in changes.text)) return saved;
  return changes.text[key] ?? defaultValue;
}

/**
 * Stages a text edit. `value === null`, or a value equal to the built-in text, means "use the built-in
 * text". An edit that leaves the text as it is saved is dropped, so the draft only ever holds real changes.
 */
export function stageText(changes: Changes, key: string, value: string | null, saved: string, defaultValue: string): Changes {
  const next = value === null || value === defaultValue ? null : value;
  const effective = next ?? defaultValue;
  const text = { ...changes.text };
  if (effective === saved) delete text[key];
  else text[key] = next;
  return { ...changes, text };
}

/** Stages a photo edit; putting everything back as saved drops it from the draft. */
export function stagePhoto(changes: Changes, key: string, value: PhotoValue, saved: PhotoValue): Changes {
  const photos = { ...changes.photos };
  if (samePhoto(value, saved)) delete photos[key];
  else photos[key] = value;
  return { ...changes, photos };
}

/** Stages a new order for one list; putting it back as saved drops it from the draft. */
export function stageOrder(changes: Changes, scope: string, ids: string[], saved: string[]): Changes {
  const order = { ...changes.order };
  if (ids.length === saved.length && ids.every((id, index) => id === saved[index])) delete order[scope];
  else order[scope] = ids;
  return { ...changes, order };
}

/** Stages what one list hides; going back to what is saved drops it from the draft. */
export function stageHidden(changes: Changes, scope: string, ids: string[], saved: string[]): Changes {
  const hidden = { ...(changes.hidden ?? {}) };
  const same = ids.length === saved.length && ids.every((id) => saved.includes(id));
  if (same) delete hidden[scope];
  else hidden[scope] = ids;
  return { ...changes, hidden };
}

/** Hides `id` in `scope`, or shows it again when it is hidden. */
export function toggleHidden(changes: Changes, scope: string, id: string, saved: string[]): Changes {
  const current = changes.hidden?.[scope] ?? saved;
  const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
  return stageHidden(changes, scope, next, saved);
}

function sameStyle(a: ElementStyle | null, b: ElementStyle | null): boolean {
  const normalize = (style: ElementStyle | null) => {
    const value = normalizeElementStyle(style);
    return value ? JSON.stringify(Object.fromEntries(Object.entries(value).sort(([left], [right]) => left.localeCompare(right)))) : null;
  };
  return normalize(a) === normalize(b);
}

/** Stages a style adjustment, or removes it when it is back at its published values. */
export function stageStyle(changes: Changes, value: StyleChange, saved: ElementStyle | null): Changes {
  const key = elementStyleKey(value.page, value.target);
  const style = normalizeElementStyle(value.style);
  const styles = { ...changes.styles };
  if (sameStyle(style, saved)) delete styles[key];
  else styles[key] = { ...value, style };
  return { ...changes, styles };
}

export function removeChange(changes: Changes, kind: "text" | "photo" | "order" | "style" | "hidden", key: string): Changes {
  if (kind === "hidden") {
    const hidden = { ...(changes.hidden ?? {}) };
    delete hidden[key];
    return { ...changes, hidden };
  }
  if (kind === "text") {
    const text = { ...changes.text };
    delete text[key];
    return { ...changes, text };
  }
  if (kind === "order") {
    const order = { ...changes.order };
    delete order[key];
    return { ...changes, order };
  }
  if (kind === "style") {
    const styles = { ...changes.styles };
    delete styles[key];
    return { ...changes, styles };
  }
  const photos = { ...changes.photos };
  delete photos[key];
  return { ...changes, photos };
}

// --- Undo and redo ---------------------------------------------------------

export type History = { past: Changes[]; future: Changes[] };
export const emptyHistory: History = { past: [], future: [] };
const LIMIT = 100;

/** Remember `before` so the edit about to happen can be undone. Any redo is no longer meaningful. */
export function remember(history: History, before: Changes): History {
  return { past: [...history.past, before].slice(-LIMIT), future: [] };
}

export function undo(history: History, current: Changes): { history: History; changes: Changes } | null {
  const previous = history.past.at(-1);
  if (!previous) return null;
  return { history: { past: history.past.slice(0, -1), future: [current, ...history.future] }, changes: previous };
}

export function redo(history: History, current: Changes): { history: History; changes: Changes } | null {
  const [next, ...rest] = history.future;
  if (!next) return null;
  return { history: { past: [...history.past, current], future: rest }, changes: next };
}

// --- Publishing ------------------------------------------------------------

/** The request body for PUT /api/admin/content: every staged text in one all-or-nothing call. */
export const contentPayload = (locale: "mn" | "en", changes: Changes, keys?: readonly string[]) => ({
  locale,
  values: keys
    ? Object.fromEntries(keys.filter((key) => key in changes.text).map((key) => [key, changes.text[key]]))
    : changes.text,
});

/** The request body for PUT /api/admin/layout. */
export const layoutPayload = (changes: Changes) => ({ lists: changes.order });

/** After a publish: what failed stays in the draft, what succeeded is cleared. */
export function afterPublish(changes: Changes, published: { text: boolean; textKeys?: string[]; photos: string[]; order?: boolean; styles?: string[]; hidden?: string[] }): Changes {
  const text = published.textKeys
    ? Object.fromEntries(Object.entries(changes.text).filter(([key]) => !published.textKeys!.includes(key)))
    : published.text ? {} : changes.text;
  return {
    order: published.order ? {} : changes.order,
    text,
    photos: Object.fromEntries(Object.entries(changes.photos).filter(([key]) => !published.photos.includes(key))),
    styles: Object.fromEntries(Object.entries(changes.styles).filter(([key]) => !(published.styles ?? []).includes(key))),
    hidden: Object.fromEntries(Object.entries(changes.hidden ?? {}).filter(([scope]) => !(published.hidden ?? []).includes(scope))),
  };
}
