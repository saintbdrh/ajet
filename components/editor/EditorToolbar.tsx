"use client";

import Link from "next/link";
import type { EditorPage } from "@/lib/editor-fields";
import type { TextLocale } from "@/lib/i18n";
import { editorText } from "./strings";

type Props = {
  locale: TextLocale;
  email: string;
  /** Current path without the locale prefix, e.g. "/fleet". */
  path: string;
  pages: EditorPage[];
  highlight: boolean;
  readOnly: boolean;
  /** How many edits are waiting to be published. */
  count: number;
  canUndo: boolean;
  canRedo: boolean;
  /** `true` while the page shows the saved version instead of the draft. */
  comparing: boolean;
  publishing: boolean;
  onNavigate: (path: string) => void;
  onHighlight: (value: boolean) => void;
  onUndo: () => void;
  onRedo: () => void;
  onCompare: (value: boolean) => void;
  onReview: () => void;
  onDiscard: () => void;
  onPublish: () => void;
};

/**
 * The floating bar. It stays out of the page flow and out of the way: page switcher, language
 * switch, the "show editable areas" toggle, and a way back to the dashboard. When there are
 * unpublished edits a second row appears with undo, redo, before/after, the list of changes,
 * discard and Publish.
 *
 * Language and dashboard are plain links on purpose: a full navigation refreshes the page's
 * content and keeps the edit cookie, which a client-side push would skip.
 */
export default function EditorToolbar({
  locale, email, path, pages, highlight, readOnly, count, canUndo, canRedo, comparing, publishing,
  onNavigate, onHighlight, onUndo, onRedo, onCompare, onReview, onDiscard, onPublish,
}: Props) {
  const known = pages.some((page) => page.path === path);
  const other: TextLocale = locale === "mn" ? "en" : "mn";
  const showDraft = !readOnly && (count > 0 || canUndo || canRedo);

  return (
    <div className="ajet-toolbar" data-ajet-ui role="toolbar" aria-label={editorText(locale, "editing")}>
      <span className="ajet-toolbar__badge">
        <i aria-hidden="true" />
        {editorText(locale, "editing")}
      </span>

      <label className="ajet-toolbar__control">
        <span className="ajet-toolbar__label">{editorText(locale, "page")}</span>
        <select value={path} onChange={(event) => onNavigate(event.currentTarget.value)}>
          {!known && <option value={path}>{path}</option>}
          {pages.map((page) => <option key={page.path} value={page.path}>{page.label}</option>)}
        </select>
      </label>

      <a className="ajet-toolbar__link" href={`/${other}${path}`}>{other.toUpperCase()}</a>

      <label className="ajet-toolbar__check">
        <input type="checkbox" checked={highlight} onChange={(event) => onHighlight(event.currentTarget.checked)} />
        {highlight ? editorText(locale, "highlightOn") : editorText(locale, "highlight")}
      </label>

      <span className="ajet-toolbar__email" title={email}>{email}</span>

      <Link className="ajet-toolbar__link" href="/admin">{editorText(locale, "dashboard")}</Link>
      {/* A route handler, not a page: a full navigation is what clears the cookie and reloads. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a className="ajet-toolbar__exit" href="/api/edit-mode?on=0">{editorText(locale, "exit")}</a>

      {showDraft && (
        <div className="ajet-toolbar__changes" role="group" aria-label={editorText(locale, "changes")}>
          <button type="button" className="ajet-toolbar__tool" onClick={onUndo} disabled={!canUndo} title="Ctrl/Cmd+Z">↶ {editorText(locale, "undo")}</button>
          <button type="button" className="ajet-toolbar__tool" onClick={onRedo} disabled={!canRedo} title="Ctrl/Cmd+Shift+Z">↷ {editorText(locale, "redo")}</button>
          <button type="button" className="ajet-toolbar__tool ajet-toolbar__count" onClick={onReview} disabled={count === 0}>
            {count} {editorText(locale, "pending")}
          </button>
          <button type="button" className="ajet-toolbar__tool" aria-pressed={comparing} onClick={() => onCompare(!comparing)} disabled={count === 0}>
            {comparing ? editorText(locale, "showingBefore") : editorText(locale, "compare")}
          </button>
          <button type="button" className="ajet-toolbar__tool" onClick={onDiscard} disabled={count === 0 || publishing}>{editorText(locale, "discard")}</button>
          <button type="button" className="ajet-toolbar__publish" onClick={onPublish} disabled={count === 0 || publishing}>
            {publishing ? editorText(locale, "publishing") : `${editorText(locale, "publish")} (${count})`}
          </button>
        </div>
      )}

      <p className="ajet-toolbar__hint" data-readonly={readOnly ? "true" : undefined}>
        {readOnly ? editorText(locale, "readOnly") : editorText(locale, "hintInline")}
      </p>
    </div>
  );
}
