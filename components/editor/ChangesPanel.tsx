"use client";

import type { TextLocale } from "@/lib/i18n";
import { editorText } from "./strings";

/** One unpublished change, ready to show: what the site says now and what it will say. */
export type ChangeRow =
  | { kind: "text"; key: string; label: string; before: string; after: string }
  | { kind: "style"; key: string; page: string; target: string; label: string; before: string; after: string }
  | { kind: "photo"; key: string; label: string; beforeUrl: string; afterUrl: string }
  /** A list or section order; `before`/`after` are the item names in order. */
  | { kind: "order"; key: string; label: string; before: string[]; after: string[] }
  /** What a list hides: `before` is what visitors miss now, `after` says what is hidden or shown again. */
  | { kind: "hidden"; key: string; label: string; before: string[]; after: string[] };

type Props = {
  locale: TextLocale;
  rows: ChangeRow[];
  onJump: (row: ChangeRow) => void;
  onRevert: (row: ChangeRow) => void;
  onClose: () => void;
};

/** The review drawer: every unpublished change as before and after, with revert and "show on page". */
export default function ChangesPanel({ locale, rows, onJump, onRevert, onClose }: Props) {
  return (
    <aside className="ajet-panel" data-ajet-ui role="dialog" aria-label={editorText(locale, "reviewTitle")}>
      <header className="ajet-panel__head">
        <div>
          <p className="ajet-panel__kind">{editorText(locale, "changes")}</p>
          <h2>{editorText(locale, "reviewTitle")}</h2>
        </div>
        <button type="button" className="ajet-icon" onClick={onClose} aria-label={editorText(locale, "close")}>×</button>
      </header>

      {rows.length === 0 && <p className="ajet-panel__help">{editorText(locale, "noChanges")}</p>}

      <ul className="ajet-changes">
        {rows.map((row) => (
          <li key={`${row.kind}:${row.key}`} className="ajet-change">
            <p className="ajet-change__label">{row.label}</p>
            {row.kind === "order" || row.kind === "hidden" ? (
              <div className="ajet-change__pair">
                <div className="ajet-change__side ajet-change__side--before">
                  <span>{editorText(locale, "before")}</span>
                  <ol>{row.before.map((name, position) => <li key={`${position}:${name}`}>{name}</li>)}</ol>
                </div>
                <div className="ajet-change__side ajet-change__side--after">
                  <span>{editorText(locale, "after")}</span>
                  <ol>{row.after.map((name, position) => <li key={`${position}:${name}`}>{name}</li>)}</ol>
                </div>
              </div>
            ) : row.kind === "text" || row.kind === "style" ? (
              <div className="ajet-change__pair">
                <div className="ajet-change__side ajet-change__side--before">
                  <span>{editorText(locale, "before")}</span>
                  <p>{row.before}</p>
                </div>
                <div className="ajet-change__side ajet-change__side--after">
                  <span>{editorText(locale, "after")}</span>
                  <p>{row.after}</p>
                </div>
              </div>
            ) : (
              <>
                <div className="ajet-change__pair">
                  <div className="ajet-change__side ajet-change__side--before">
                    <span>{editorText(locale, "before")}</span>
                    <img src={row.beforeUrl} alt="" />
                  </div>
                  <div className="ajet-change__side ajet-change__side--after">
                    <span>{editorText(locale, "after")}</span>
                    <img src={row.afterUrl} alt="" />
                  </div>
                </div>
                <p className="ajet-panel__help">{editorText(locale, "photoChanged")}</p>
              </>
            )}
            <div className="ajet-change__actions">
              <button type="button" className="ajet-button ajet-button--quiet" onClick={() => onJump(row)}>{editorText(locale, "jump")}</button>
              <button type="button" className="ajet-button ajet-button--quiet" onClick={() => onRevert(row)}>{editorText(locale, "revert")}</button>
            </div>
          </li>
        ))}
      </ul>
    </aside>
  );
}
