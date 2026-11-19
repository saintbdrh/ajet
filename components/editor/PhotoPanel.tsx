"use client";

import { photoLabels } from "@/lib/photo-slots";
import { useRef, useState } from "react";
import type { EditorSlot } from "@/lib/editor-fields";
import type { Locale } from "@/lib/i18n";
import { mediaUrl } from "@/lib/media";
import { optimizedImage, uploadFile } from "@/lib/media-upload";
import { editorText } from "./strings";
import type { PhotoDraft } from "./types";

type Props = {
  locale: Locale;
  slot: EditorSlot;
  saving: boolean;
  error: string;
  /** Live preview: updates the real page image while the focal point is dragged. */
  onPreview: (draft: PhotoDraft) => void;
  onSave: (draft: PhotoDraft) => void;
  onClose: () => void;
};

const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

/** The photo drawer: replace the file, drag the focal point, fix the alt text, save. */
export default function PhotoPanel({ locale, slot, saving, error, onPreview, onSave, onClose }: Props) {
  const [draft, setDraft] = useState<PhotoDraft>({ imageKey: slot.imageKey, focalX: slot.focalX, focalY: slot.focalY, altMn: slot.altMn, altEn: slot.altEn });
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const frame = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const next = (patch: Partial<PhotoDraft>) => {
    const value = { ...draft, ...patch };
    setDraft(value);
    onPreview(value);
  };

  function moveFocus(event: React.PointerEvent<HTMLDivElement>) {
    const rect = frame.current?.getBoundingClientRect();
    if (!rect) return;
    next({
      focalX: clamp(((event.clientX - rect.left) / rect.width) * 100),
      focalY: clamp(((event.clientY - rect.top) / rect.height) * 100),
    });
  }

  async function choose(file?: File) {
    if (!file) return;
    setBusy(true);
    setUploadError("");
    try {
      const optimized = await optimizedImage(file);
      const key = await uploadFile(optimized.file, { width: optimized.width, height: optimized.height, durationMs: null });
      next({ imageKey: key });
    } catch {
      setUploadError(editorText(locale, "uploadFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside className="ajet-panel" data-ajet-ui role="dialog" aria-label={editorText(locale, "photo")}>
      <header className="ajet-panel__head">
        <div>
          <p className="ajet-panel__kind">{editorText(locale, "photo")}</p>
          <h2>{photoLabels[slot.key]?.[locale] ?? slot.key}</h2>
        </div>
        <button type="button" className="ajet-icon" onClick={onClose} aria-label={editorText(locale, "close")}>×</button>
      </header>

      <div
        ref={frame}
        className="ajet-photo"
        role="button"
        tabIndex={0}
        aria-label={editorText(locale, "focalHelp")}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          moveFocus(event);
        }}
        onPointerMove={(event) => {
          if (event.buttons === 1) moveFocus(event);
        }}
        onKeyDown={(event) => {
          const step = event.shiftKey ? 10 : 1;
          const delta = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
          if (!delta) return;
          event.preventDefault();
          next({ focalX: clamp(draft.focalX + delta[0]), focalY: clamp(draft.focalY + delta[1]) });
        }}
      >
        <img src={mediaUrl(draft.imageKey)} alt="" style={{ objectPosition: `${draft.focalX}% ${draft.focalY}%` }} draggable={false} />
        <i style={{ left: `${draft.focalX}%`, top: `${draft.focalY}%` }} aria-hidden="true" />
      </div>
      <p className="ajet-panel__help">{editorText(locale, "focalHelp")}</p>

      <input ref={picker} hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void choose(event.currentTarget.files?.[0])} />
      <button type="button" className="ajet-button ajet-button--quiet ajet-panel__wide" disabled={busy} onClick={() => picker.current?.click()}>
        {busy ? editorText(locale, "upload") : editorText(locale, "replace")}
      </button>

      <label className="ajet-panel__field">
        <span>{editorText(locale, "altMn")}</span>
        <input value={draft.altMn} maxLength={300} onChange={(event) => next({ altMn: event.currentTarget.value })} />
      </label>
      <label className="ajet-panel__field">
        <span>{editorText(locale, "altEn")}</span>
        <input value={draft.altEn} maxLength={300} onChange={(event) => next({ altEn: event.currentTarget.value })} />
      </label>

      {(uploadError || error) && <p className="ajet-panel__error" role="alert">{uploadError || error}</p>}

      <footer className="ajet-panel__foot">
        <button type="button" className="ajet-button ajet-button--quiet" onClick={onClose}>{editorText(locale, "cancel")}</button>
        <button type="button" className="ajet-button" disabled={saving || busy || !draft.altMn.trim() || !draft.altEn.trim()} onClick={() => onSave(draft)}>
          {saving ? editorText(locale, "saving") : editorText(locale, "apply")}
        </button>
      </footer>
    </aside>
  );
}
