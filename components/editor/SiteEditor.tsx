"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  afterPublish, contentPayload, countChanges, effectiveText, emptyChanges, emptyHistory, layoutPayload, redo as redoStep, remember,
  removeChange, stageOrder, stagePhoto, stageText, undo as undoStep, type Changes, type History, type PhotoValue,
} from "@/lib/editor-changes";
import type { EditorField, EditorPage, EditorSlot } from "@/lib/editor-fields";
import type { Locale } from "@/lib/i18n";
import { isVideoKey, mediaUrl } from "@/lib/media";
import { photoLabels } from "@/lib/photo-slots";
import ChangesPanel, { type ChangeRow } from "./ChangesPanel";
import EditorToolbar from "./EditorToolbar";
import PhotoPanel from "./PhotoPanel";
import ReorderLayer from "./ReorderLayer";
import TextPanel from "./TextPanel";
import { clearOrders, itemLabel, paintOrders, readOrders } from "./reorder";
import type { PhotoDraft } from "./types";
import { applyPhoto, applyText, bindInputs, bindPhotos, bindText, buildTextIndex, INPUT_CLASS, normalizeText, PHOTO_CLASS, TEXT_CLASS } from "./bind";
import { editorText, listLabel } from "./strings";
import "./editor.css";

type Panel =
  | { kind: "text"; key: string; candidates: string[] }
  | { kind: "photo"; key: string }
  | null;

type Props = {
  locale: Locale;
  email: string;
  /** `false` for roles that may not change content; the editor then only explains itself. */
  readOnly: boolean;
  fields: EditorField[];
  slots: EditorSlot[];
  pages: EditorPage[];
  /** Public path → copy group, so two fields with the same text can be told apart. */
  pageGroups: Record<string, string>;
};

const slotValue = (slot: EditorSlot): PhotoValue => ({ imageKey: slot.imageKey, focalX: slot.focalX, focalY: slot.focalY, altMn: slot.altMn, altEn: slot.altEn });
const isTyping = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

/**
 * The on-site editor.
 *
 * Mounted by app/[locale]/layout.tsx only when the visitor has a valid admin session and the
 * edit-mode cookie, so visitors never download it. It renders the real page and binds text and
 * photos to their CMS keys (components/editor/bind.ts).
 *
 * Edits are a draft: typing on a text or applying a photo changes the page you are looking at, marks
 * what changed, and can be compared with the published version, undone, reviewed and discarded. Nothing
 * reaches visitors until Publish, which goes through the existing admin APIs (they keep their own
 * authorisation, validation and revision history, so every publish can still be restored).
 */
export default function SiteEditor({ locale, email, readOnly, fields, slots: initialSlots, pages, pageGroups }: Props) {
  const pathname = usePathname() ?? `/${locale}`;
  const path = pathname.replace(/^\/(mn|en)/, "");
  const pageGroup = pageGroups[path] ?? null;
  const router = useRouter();

  // What is published (saved) now, per key and per photo slot.
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(fields.map((field) => [field.key, field.value])));
  const [slots, setSlots] = useState<EditorSlot[]>(initialSlots);
  // The published order of each list on the pages seen so far (read from the page as it was rendered).
  const [savedOrders, setSavedOrders] = useState<Record<string, string[]>>({});
  const savedOrdersRef = useRef(savedOrders);
  const dragBefore = useRef<Changes | null>(null);
  // The draft on top of it.
  const [changes, setChangesState] = useState<Changes>(emptyChanges);
  const [history, setHistoryState] = useState<History>(emptyHistory);
  const [compare, setCompare] = useState(false);
  const [review, setReview] = useState(false);
  const [panel, setPanel] = useState<Panel>(null);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [highlight, setHighlight] = useState(true);

  // Event handlers and the DOM observer outlive a render, so they read the latest state through refs.
  const valuesRef = useRef(values);
  const slotsRef = useRef(slots);
  const changesRef = useRef(changes);
  const historyRef = useRef(history);
  const compareRef = useRef(compare);

  const fieldByKey = useMemo(() => new Map(fields.map((field) => [field.key, field])), [fields]);
  const liveFields = useMemo(() => fields.map((field) => ({ ...field, value: values[field.key] ?? field.value })), [fields, values]);
  const index = useMemo(() => buildTextIndex(liveFields, pageGroup), [liveFields, pageGroup]);
  const indexRef = useRef(index);

  const setDraft = useCallback((next: Changes, nextHistory?: History) => {
    changesRef.current = next;
    setChangesState(next);
    if (nextHistory) {
      historyRef.current = nextHistory;
      setHistoryState(nextHistory);
    }
  }, []);
  /** A new edit: remember the draft as it was, so it can be undone. */
  const edit = useCallback((next: Changes) => setDraft(next, remember(historyRef.current, changesRef.current)), [setDraft]);

  const savedText = useCallback((key: string) => valuesRef.current[key] ?? fieldByKey.get(key)?.value ?? "", [fieldByKey]);

  const commitText = useCallback((key: string, value: string | null) => {
    const field = fieldByKey.get(key);
    if (!field) return;
    edit(stageText(changesRef.current, key, value, savedText(key), field.defaultValue));
  }, [edit, fieldByKey, savedText]);

  const commitPhoto = useCallback((key: string, draft: PhotoDraft) => {
    const saved = slotsRef.current.find((slot) => slot.key === key);
    if (saved) edit(stagePhoto(changesRef.current, key, draft, slotValue(saved)));
  }, [edit]);

  // --- Painting the draft onto the page --------------------------------------
  const painted = useRef({ text: new Set<string>(), photos: new Set<string>() });
  const editing = useRef<{ el: HTMLElement; key: string; original: string; multiline: boolean; cleanup: () => void } | null>(null);

  /** Shows the draft (or, while comparing, what is published) and marks every edited element. */
  const paint = useCallback(() => {
    const draft = changesRef.current;
    const showBefore = compareRef.current;
    for (const key of new Set([...Object.keys(draft.text), ...painted.current.text])) {
      const field = fieldByKey.get(key);
      if (!field || editing.current?.key === key) continue;
      const saved = savedText(key);
      applyText(key, showBefore ? saved : effectiveText(draft, key, saved, field.defaultValue));
      for (const element of document.querySelectorAll(`[data-ajet-key="${CSS.escape(key)}"]`)) {
        if (key in draft.text) element.setAttribute("data-ajet-changed", "true");
        else element.removeAttribute("data-ajet-changed");
      }
    }
    painted.current.text = new Set(Object.keys(draft.text));
    for (const key of new Set([...Object.keys(draft.photos), ...painted.current.photos])) {
      const slot = slotsRef.current.find((item) => item.key === key);
      if (!slot) continue;
      const value = !showBefore && draft.photos[key] ? draft.photos[key] : slotValue(slot);
      applyPhoto(key, mediaUrl(value.imageKey), value.focalX, value.focalY);
      for (const element of document.querySelectorAll(`[data-ajet-slot="${CSS.escape(key)}"]`)) {
        if (key in draft.photos) element.setAttribute("data-ajet-changed", "true");
        else element.removeAttribute("data-ajet-changed");
      }
    }
    painted.current.photos = new Set(Object.keys(draft.photos));
    paintOrders(showBefore ? savedOrdersRef.current : { ...savedOrdersRef.current, ...draft.order });
  }, [fieldByKey, savedText]);
  const paintRef = useRef(paint);

  // Keep the refs current. Done after render (not during it), and before the effects below use them.
  useEffect(() => {
    valuesRef.current = values;
    slotsRef.current = slots;
    compareRef.current = compare;
    indexRef.current = index;
    paintRef.current = paint;
    savedOrdersRef.current = savedOrders;
  });

  useEffect(() => {
    document.body.dataset.ajetCompare = String(compare);
    paint();
  }, [compare, changes, values, slots, savedOrders, paint]);

  // Leaving edit mode puts the page back exactly as it is rendered.
  useEffect(() => () => clearOrders(), []);

  // --- Binding -------------------------------------------------------------
  useEffect(() => {
    document.body.classList.add("ajet-editing");
    document.body.dataset.ajetHighlight = String(highlight);
    return () => {
      document.body.classList.remove("ajet-editing");
      delete document.body.dataset.ajetHighlight;
      delete document.body.dataset.ajetCompare;
    };
  }, [highlight]);

  useEffect(() => {
    if (readOnly) return;
    let frame = 0;
    const run = () => {
      frame = 0;
      bindText(document.body, index);
      bindInputs(document.body, index);
      bindPhotos(document.body, slots);
      // A list seen for the first time: the order it was rendered in is the published order.
      const found = readOrders();
      const unseen = Object.keys(found).filter((scope) => !(scope in savedOrdersRef.current));
      if (unseen.length) {
        const next = { ...savedOrdersRef.current, ...Object.fromEntries(unseen.map((scope) => [scope, found[scope]])) };
        savedOrdersRef.current = next;
        setSavedOrders(next);
      }
      paintRef.current();
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(run);
    };
    run();
    // The page updates its own DOM after a client-side navigation or a scroll-in animation; watch
    // for new text instead of guessing when it will be there. Edits are repainted onto new elements too.
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => {
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [index, slots, readOnly]);

  // --- Typing on the page ----------------------------------------------------
  const finishInline = useCallback((commit: boolean) => {
    const current = editing.current;
    if (!current) return;
    editing.current = null;
    current.cleanup();
    const { el, key, original, multiline } = current;
    el.removeAttribute("contenteditable");
    el.classList.remove("ajet-editing-now");
    const raw = el.children.length
      ? Array.from(el.childNodes).filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.nodeValue ?? "").join("")
      : el.textContent ?? "";
    const value = multiline ? raw.replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").trim() : raw.replace(/\s+/g, " ").trim();
    const unchanged = multiline ? value === original : normalizeText(value) === normalizeText(original);
    // Cancelled, emptied or untouched: put the page back exactly as it was.
    if (!commit || !value || unchanged) {
      applyText(key, original);
      paintRef.current();
      return;
    }
    commitText(key, value);
  }, [commitText]);

  const startInline = useCallback((el: HTMLElement, key: string) => {
    finishInline(true);
    const field = fieldByKey.get(key);
    if (!field) return;
    const original = effectiveText(changesRef.current, key, savedText(key), field.defaultValue);
    const multiline = Boolean(field.multiline);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        finishInline(false);
      } else if (event.key === "Enter" && !(multiline && event.shiftKey)) {
        event.preventDefault();
        el.blur();
      }
    };
    const onBlur = () => finishInline(true);
    el.addEventListener("keydown", onKeyDown);
    el.addEventListener("blur", onBlur);
    el.setAttribute("contenteditable", "plaintext-only");
    // Browsers without plaintext-only fall back to plain contenteditable.
    if (el.contentEditable !== "plaintext-only") el.setAttribute("contenteditable", "true");
    el.classList.add("ajet-editing-now");
    editing.current = { el, key, original, multiline, cleanup: () => { el.removeEventListener("keydown", onKeyDown); el.removeEventListener("blur", onBlur); } };
    el.focus();
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(el);
    selection?.removeAllRanges();
    selection?.addRange(range);
  }, [fieldByKey, finishInline, savedText]);

  // --- Opening a field -----------------------------------------------------
  const openText = useCallback((element: Element) => {
    const key = element.getAttribute("data-ajet-key");
    if (!key) return;
    const text = normalizeText(element.textContent ?? element.getAttribute("placeholder") ?? "");
    setError("");
    setReview(false);
    setPanel({ kind: "text", key, candidates: indexRef.current.get(text) ?? [key] });
  }, []);

  useEffect(() => {
    if (readOnly) return;
    function onClick(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element) || target.closest("[data-ajet-ui]")) return;
      // Placing the caret inside the text being typed: keep any link around it from being followed.
      if (editing.current?.el.contains(target)) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      const photo = target.closest(`.${PHOTO_CLASS}`);
      if (photo) {
        const key = photo.getAttribute("data-ajet-slot");
        if (!key) return;
        event.preventDefault();
        event.stopPropagation();
        setError("");
        setReview(false);
        setPanel({ kind: "photo", key });
        return;
      }
      const text = target.closest<HTMLElement>(`.${TEXT_CLASS}, .${INPUT_CLASS}`);
      if (!text) return;
      event.preventDefault();
      event.stopPropagation();
      const key = text.getAttribute("data-ajet-key");
      const candidates = indexRef.current.get(normalizeText(text.textContent ?? "")) ?? [];
      // Form placeholders, Shift+click and words used by several fields need the drawer (it can choose the field).
      if (!key || text.classList.contains(INPUT_CLASS) || event.shiftKey || candidates.length > 1) openText(text);
      else startInline(text, key);
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [openText, startInline, readOnly]);

  const closePanel = useCallback(() => {
    setPanel(null);
    setError("");
    paintRef.current(); // a photo preview that was not applied goes back to the draft or the published photo
  }, []);

  // --- Arranging cards and sections ------------------------------------------
  const setOrder = useCallback((scope: string, ids: string[]) => stageOrder(changesRef.current, scope, ids, savedOrdersRef.current[scope] ?? ids), []);
  const moveOrder = useCallback((scope: string, ids: string[]) => edit(setOrder(scope, ids)), [edit, setOrder]);
  const dragStart = useCallback(() => { dragBefore.current = changesRef.current; }, []);
  const dragLive = useCallback((scope: string, ids: string[]) => setDraft(setOrder(scope, ids)), [setDraft, setOrder]);
  const dragEnd = useCallback(() => {
    const before = dragBefore.current;
    dragBefore.current = null;
    // The whole drag is one undo step.
    if (before && before !== changesRef.current) setDraft(changesRef.current, remember(historyRef.current, before));
  }, [setDraft]);

  // --- Undo, redo, discard ---------------------------------------------------
  const doUndo = useCallback(() => {
    const step = undoStep(historyRef.current, changesRef.current);
    if (step) setDraft(step.changes, step.history);
  }, [setDraft]);
  const doRedo = useCallback(() => {
    const step = redoStep(historyRef.current, changesRef.current);
    if (step) setDraft(step.changes, step.history);
  }, [setDraft]);
  const discard = useCallback(() => {
    if (!window.confirm(editorText(locale, "discardConfirm"))) return;
    setDraft(emptyChanges, emptyHistory);
    setCompare(false);
    setReview(false);
  }, [locale, setDraft]);

  useEffect(() => {
    if (readOnly) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closePanel();
        setReview(false);
        return;
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z" && !isTyping(event.target)) {
        event.preventDefault();
        if (event.shiftKey) doRedo();
        else doUndo();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closePanel, doRedo, doUndo, readOnly]);

  const count = countChanges(changes);
  useEffect(() => {
    if (count === 0) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [count]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3200);
    return () => clearTimeout(timer);
  }, [notice]);

  // --- Publishing ----------------------------------------------------------
  async function publish() {
    finishInline(true);
    const draft = changesRef.current;
    if (countChanges(draft) === 0) return;
    setPublishing(true);
    setError("");
    const done = { text: false, photos: [] as string[], order: false };
    let failed = false;
    try {
      if (Object.keys(draft.order).length === 0) done.order = true;
      else {
        const response = await fetch("/api/admin/layout", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(layoutPayload(draft)),
        });
        const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (response.ok && data.ok) done.order = true;
        else {
          failed = true;
          setError(typeof data.error === "string" ? data.error : editorText(locale, "saveFailed"));
        }
      }
      if (Object.keys(draft.text).length === 0) done.text = true;
      else {
        const response = await fetch("/api/admin/content", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(contentPayload(locale, draft)),
        });
        const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (response.ok && data.ok) done.text = true;
        else {
          failed = true;
          setError(typeof data.error === "string" ? data.error : editorText(locale, "saveFailed"));
        }
      }
      for (const [key, value] of Object.entries(draft.photos)) {
        const slot = slotsRef.current.find((item) => item.key === key);
        if (!slot) continue;
        const response = await fetch("/api/admin/photos", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            key, imageKey: value.imageKey, posterKey: isVideoKey(value.imageKey) ? slot.posterKey : null,
            focalX: value.focalX, focalY: value.focalY, altMn: value.altMn, altEn: value.altEn,
            creditText: slot.creditText, creditUrl: slot.creditUrl,
          }),
        });
        const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (response.ok && data.ok) done.photos.push(key);
        else {
          failed = true;
          setError(typeof data.error === "string" ? data.error : editorText(locale, "saveFailed"));
        }
      }
    } catch {
      failed = true;
      setError(editorText(locale, "saveFailed"));
    }
    // What was published is now the saved version; what failed stays in the draft.
    if (done.order && Object.keys(draft.order).length) {
      const next = { ...savedOrdersRef.current, ...draft.order };
      savedOrdersRef.current = next;
      setSavedOrders(next);
    }
    if (done.text) {
      setValues((current) => {
        const next = { ...current };
        for (const key of Object.keys(draft.text)) next[key] = effectiveText(draft, key, current[key] ?? "", fieldByKey.get(key)?.defaultValue ?? "");
        return next;
      });
    }
    if (done.photos.length) {
      setSlots((current) => current.map((slot) => {
        const value = done.photos.includes(slot.key) ? draft.photos[slot.key] : null;
        return value
          ? { ...slot, ...value, path: mediaUrl(value.imageKey), posterKey: isVideoKey(value.imageKey) ? slot.posterKey : null, posterPath: isVideoKey(value.imageKey) ? slot.posterPath : null }
          : slot;
      }));
    }
    const left = afterPublish(draft, done);
    if (countChanges(left) === 0) setDraft(left, emptyHistory);
    else setDraft(left);
    setCompare(false);
    setPublishing(false);
    if (failed) setNotice(editorText(locale, "publishFailed"));
    else {
      setNotice(editorText(locale, "published"));
      setReview(false);
      router.refresh();
    }
  }

  // --- Reviewing -----------------------------------------------------------
  const savedNow = (key: string) => values[key] ?? fieldByKey.get(key)?.value ?? "";
  const rows: ChangeRow[] = [
    ...Object.keys(changes.text).map((key): ChangeRow => {
      const field = fieldByKey.get(key);
      return { kind: "text", key, label: field?.label ?? key, before: savedNow(key), after: effectiveText(changes, key, savedNow(key), field?.defaultValue ?? "") };
    }),
    ...Object.keys(changes.photos).map((key): ChangeRow => {
      const saved = slots.find((slot) => slot.key === key);
      return { kind: "photo", key, label: photoLabels[key]?.[locale] ?? key, beforeUrl: mediaUrl(saved?.imageKey ?? ""), afterUrl: mediaUrl(changes.photos[key].imageKey) };
    }),
    ...Object.keys(changes.order).map((scope): ChangeRow => ({
      kind: "order", key: scope, label: listLabel(locale, scope),
      before: (savedOrders[scope] ?? []).map((id) => itemLabel(scope, id)),
      after: changes.order[scope].map((id) => itemLabel(scope, id)),
    })),
  ];
  const jump = (row: ChangeRow) => {
    const selector = row.kind === "text" ? `[data-ajet-key="${CSS.escape(row.key)}"]`
      : row.kind === "order" ? `[data-ajet-list="${CSS.escape(row.key)}"]` : `[data-ajet-slot="${CSS.escape(row.key)}"]`;
    const element = document.querySelector(selector);
    if (!element) return;
    element.scrollIntoView({ block: "center", behavior: "smooth" });
    element.classList.add("ajet-flash");
    setTimeout(() => element.classList.remove("ajet-flash"), 1400);
  };
  const revert = (row: ChangeRow) => edit(removeChange(changesRef.current, row.kind, row.key));

  // --- Rendering -----------------------------------------------------------
  const rawField = panel?.kind === "text" ? fieldByKey.get(panel.key) ?? null : null;
  const shown = (item: EditorField): EditorField => ({ ...item, value: effectiveText(changes, item.key, values[item.key] ?? item.value, item.defaultValue) });
  const field = rawField ? shown(rawField) : null;
  const candidates = panel?.kind === "text" ? panel.candidates.map((key) => fieldByKey.get(key)).filter((item): item is EditorField => Boolean(item)).map(shown) : [];
  const slotSaved = panel?.kind === "photo" ? slots.find((item) => item.key === panel.key) ?? null : null;
  const slot = slotSaved ? { ...slotSaved, ...(changes.photos[slotSaved.key] ?? {}) } : null;

  return (
    <>
      <EditorToolbar
        locale={locale}
        email={email}
        path={path}
        pages={pages}
        highlight={highlight}
        readOnly={readOnly}
        count={count}
        canUndo={history.past.length > 0}
        canRedo={history.future.length > 0}
        comparing={compare}
        publishing={publishing}
        onNavigate={(next) => router.push(`/${locale}${next}`)}
        onHighlight={setHighlight}
        onUndo={doUndo}
        onRedo={doRedo}
        onCompare={setCompare}
        onReview={() => { setPanel(null); setReview((open) => !open); }}
        onDiscard={discard}
        onPublish={() => void publish()}
      />

      {!readOnly && !compare && !publishing && (
        <ReorderLayer
          locale={locale}
          orders={{ ...savedOrders, ...changes.order }}
          version={JSON.stringify({ ...savedOrders, ...changes.order })}
          onMove={moveOrder}
          onDragStart={dragStart}
          onDragLive={dragLive}
          onDragEnd={dragEnd}
        />
      )}

      {review && <ChangesPanel locale={locale} rows={rows} onJump={jump} onRevert={revert} onClose={() => setReview(false)} />}

      {field && (
        <TextPanel
          key={field.key}
          locale={locale}
          field={field}
          candidates={candidates}
          saving={false}
          error={error}
          onChoose={(key) => setPanel({ kind: "text", key, candidates: panel?.kind === "text" ? panel.candidates : [key] })}
          onSave={(value) => { commitText(field.key, value); setPanel(null); }}
          onClose={closePanel}
        />
      )}

      {slot && (
        <PhotoPanel
          key={slot.key}
          locale={locale}
          slot={slot}
          saving={false}
          error={error}
          onPreview={(draft) => applyPhoto(slot.key, mediaUrl(draft.imageKey), draft.focalX, draft.focalY)}
          onSave={(draft) => { commitPhoto(slot.key, draft); setPanel(null); }}
          onClose={closePanel}
        />
      )}

      {(notice || (error && !panel)) && (
        <p className={`ajet-toast${error && !panel ? " ajet-toast--error" : ""}`} data-ajet-ui role={error && !panel ? "alert" : "status"}>{error && !panel ? error : notice}</p>
      )}
    </>
  );
}
