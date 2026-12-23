"use client";

import { useEffect, useRef, useState } from "react";
import type { EditorField } from "@/lib/editor-fields";
import type { ElementStyle } from "@/lib/element-styles";
import type { TextLocale } from "@/lib/i18n";
import { editorText } from "./strings";
import StyleControls from "./StyleControls";

type Props = {
  locale: TextLocale;
  field: EditorField;
  /** When several fields render the same text, the editor lets the user pick the right one. */
  candidates: EditorField[];
  saving: boolean;
  error: string;
  styleTarget: string | null;
  style: ElementStyle | null;
  onChoose: (key: string) => void;
  onStylePreview: (style: ElementStyle | null) => void;
  onSave: (value: string | null, style: ElementStyle | null) => void;
  onClose: () => void;
};

/** The text drawer: a plain textarea, the built-in default, and a save button. */
export default function TextPanel({ locale, field, candidates, saving, error, styleTarget, style, onChoose, onStylePreview, onSave, onClose }: Props) {
  const [draft, setDraft] = useState(field.value);
  const [draftStyle, setDraftStyle] = useState(style);
  const area = useRef<HTMLTextAreaElement>(null);
  const changed = draft !== field.value || JSON.stringify(draftStyle) !== JSON.stringify(style);
  const changeStyle = (next: ElementStyle | null) => {
    setDraftStyle(next);
    onStylePreview(next);
  };
  const save = (value: string | null) => onSave(value, draftStyle);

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

      {/* Plain wording ("other") is saved to every entry with the same text, so the choice only matters when a named field is among them. */}
      {candidates.length > 1 && candidates.some((item) => item.group !== "other") && (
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
            save(draft);
          }
        }}
      />
      <p className="ajet-panel__meta">{draft.length} / 2000 {editorText(locale, "characters")}</p>

      <p className="ajet-panel__default">
        {editorText(locale, "defaultLabel")}: <span>{field.defaultValue}</span>
      </p>

      {styleTarget && (
        <StyleControls locale={locale} kind="text" value={draftStyle} onChange={changeStyle} />
      )}

      {error && <p className="ajet-panel__error" role="alert">{error}</p>}

      <footer className="ajet-panel__foot">
        <button type="button" className="ajet-button ajet-button--quiet" disabled={saving} onClick={() => save(null)}>
          {editorText(locale, "reset")}
        </button>
        <div className="ajet-panel__ends">
          <button type="button" className="ajet-button ajet-button--quiet" onClick={onClose}>{editorText(locale, "cancel")}</button>
          <button type="button" className="ajet-button" disabled={saving || !changed} onClick={() => save(draft)}>
            {saving ? editorText(locale, "saving") : editorText(locale, "apply")}
          </button>
        </div>
      </footer>
    </aside>
  );
}
