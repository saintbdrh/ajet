"use client";

import { useEffect, useRef, useState } from "react";
import type { EditorField } from "@/lib/editor-fields";
import type { Locale } from "@/lib/i18n";
import { editorText } from "./strings";

type Props = {
  locale: Locale;
  field: EditorField;
  /** When several fields render the same text, the editor lets the user pick the right one. */
  candidates: EditorField[];
  saving: boolean;
  error: string;
  onChoose: (key: string) => void;
  onSave: (value: string | null) => void;
  onClose: () => void;
};

/** The text drawer: a plain textarea, the built-in default, and a save button. */
export default function TextPanel({ locale, field, candidates, saving, error, onChoose, onSave, onClose }: Props) {
  const [draft, setDraft] = useState(field.value);
  const area = useRef<HTMLTextAreaElement>(null);
  const changed = draft !== field.value;

  useEffect(() => {
    const element = area.current;
    if (!element) return;
    element.focus();
    element.setSelectionRange(element.value.length, element.value.length);
  }, []);

  return (
    <aside className="ajet-panel" data-ajet-ui role="dialog" aria-label={editorText(locale, "textField")}>
      <header className="ajet-panel__head">
        <div>
          <p className="ajet-panel__kind">{editorText(locale, "textField")}</p>
          <h2>{field.label}</h2>
        </div>
        <button type="button" className="ajet-icon" onClick={onClose} aria-label={editorText(locale, "close")}>×</button>
      </header>

      {candidates.length > 1 && (
        <label className="ajet-panel__field">
          <span>{editorText(locale, "chooseField")}</span>
          <select value={field.key} onChange={(event) => onChoose(event.currentTarget.value)}>
            {candidates.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}
          </select>
        </label>
      )}

      <textarea
        ref={area}
        className="ajet-panel__text"
        value={draft}
        maxLength={2000}
        rows={field.multiline ? 10 : 3}
        onChange={(event) => setDraft(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            onSave(draft);
          }
        }}
      />
      <p className="ajet-panel__meta">{draft.length} / 2000 {editorText(locale, "characters")}</p>

      <p className="ajet-panel__default">
        {editorText(locale, "defaultLabel")}: <span>{field.defaultValue}</span>
      </p>

      {error && <p className="ajet-panel__error" role="alert">{error}</p>}

      <footer className="ajet-panel__foot">
        <button type="button" className="ajet-button ajet-button--quiet" disabled={saving} onClick={() => onSave(null)}>
          {editorText(locale, "reset")}
        </button>
        <div className="ajet-panel__ends">
          <button type="button" className="ajet-button ajet-button--quiet" onClick={onClose}>{editorText(locale, "cancel")}</button>
          <button type="button" className="ajet-button" disabled={saving || !changed} onClick={() => onSave(draft)}>
            {saving ? editorText(locale, "saving") : editorText(locale, "apply")}
          </button>
        </div>
      </footer>
    </aside>
  );
}
