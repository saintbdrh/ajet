"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  afterPublish, contentPayload, countChanges, effectiveText, emptyChanges, emptyHistory, layoutPayload, redo as redoStep, remember,
  removeChange, stageOrder, stagePhoto, stageStyle, stageText, toggleHidden, undo as undoStep, type Changes, type History, type PhotoValue,
} from "@/lib/editor-changes";
import { homeCardListOf, type HomeCardList } from "@/lib/home-cards";
import type { LayoutOrders } from "@/lib/layout-order";
import type { EditorField, EditorPage, EditorSlot } from "@/lib/editor-fields";
import { elementStyleKey, normalizeElementStyle, type ElementStyle, type ElementStyleRule } from "@/lib/element-styles";
import { applyElementStyle, assignElementStyleTargets, pageStylePath, styleTargetSelector } from "@/lib/element-style-dom";
import type { TextLocale } from "@/lib/i18n";
import { isVideoKey, mediaUrl } from "@/lib/media";
import { photoLabels } from "@/lib/photo-slots";
import ChangesPanel, { type ChangeRow } from "./ChangesPanel";
import EditorToolbar from "./EditorToolbar";
import PhotoPanel from "./PhotoPanel";
import ReorderLayer from "./ReorderLayer";
import TextPanel from "./TextPanel";
import AddPanel from "./AddPanel";
import { clearOrders, itemLabel, paintOrders, readOrders } from "./reorder";
import type { PhotoDraft } from "./types";
import { applyPhoto, applyText, bindInputs, bindPhotos, bindText, buildTextIndex, discoverPhotoSlots, INPUT_CLASS, normalizeText, PHOTO_CLASS, prepareUnassignedPhotos, TEXT_CLASS } from "./bind";
import { editorText, listLabel } from "./strings";
import "./editor.css";

type Panel =
  | { kind: "text"; key: string; candidates: string[]; styleTarget: string | null }
  | { kind: "photo"; key: string; styleTarget: string | null }
  | { kind: "add"; scope: string; list: HomeCardList; styleTarget?: null }
  | null;

type Props = {
  locale: TextLocale;
  email: string;
  /** `false` for roles that may not change content; the editor then only explains itself. */
  readOnly: boolean;
  fields: EditorField[];
  slots: EditorSlot[];
  pages: EditorPage[];
  /** Public path → copy group, so two fields with the same text can be told apart. */
  pageGroups: Record<string, string>;
  styles: ElementStyleRule[];
  /** What each list hides from visitors now (lib/layout.ts getSavedHidden); the page still renders those items for the editor. */
  savedHidden?: LayoutOrders;
};

const slotValue = (slot: EditorSlot): PhotoValue => ({ imageKey: slot.imageKey, focalX: slot.focalX, focalY: slot.focalY, altMn: slot.altMn, altEn: slot.altEn });
const isTyping = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

function styleSummary(locale: TextLocale, style: ElementStyle | null): string {
  if (!style) return editorText(locale, "defaultStyle");
  const parts: string[] = [];
  if (style.kind === "text") {
    if (style.align) parts.push(editorText(locale, style.align));
    if (style.size !== undefined) parts.push(`${style.size}%`);
    if (style.bold !== undefined) parts.push(editorText(locale, style.bold ? "bold" : "regular"));
  } else {
    if (style.width !== undefined) parts.push(`${style.width}%`);
    if (style.position) parts.push(editorText(locale, style.position));
  }
  if (style.x) parts.push(`X ${style.x}px`);
  if (style.y) parts.push(`Y ${style.y}px`);
  return parts.join(" · ") || editorText(locale, "defaultStyle");
}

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
export default function SiteEditor({ locale, email, readOnly, fields, slots: initialSlots, pages, pageGroups, styles: initialStyles, savedHidden: initialHidden = {} }: Props) {
  const pathname = usePathname() ?? `/${locale}`;
  const path = pathname.replace(/^\/(mn|en)/, "");
  const stylePage = pageStylePath(pathname, locale);
  const pageGroup = pageGroups[path] ?? null;
  const router = useRouter();

  // What is published (saved) now, per key and per photo slot.
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(fields.map((field) => [field.key, field.value])));
  const [slots, setSlots] = useState<EditorSlot[]>(initialSlots);
  // The published order of each list on the pages seen so far (read from the page as it was rendered).
  const [savedOrders, setSavedOrders] = useState<Record<string, string[]>>({});
  const [savedStyles, setSavedStyles] = useState<Record<string, ElementStyle>>(() => Object.fromEntries(
    initialStyles.map((rule) => [elementStyleKey(rule.page, rule.target), rule.style]),
  ));
  const [savedHidden, setSavedHidden] = useState<Record<string, string[]>>(() => ({ ...initialHidden }) as Record<string, string[]>);
  const savedHiddenRef = useRef(savedHidden);
  // Set for one programmatic click on a card's link (the Open button), so the click opens the pop-up instead of editing.
  const passThrough = useRef(false);
  const savedOrdersRef = useRef(savedOrders);
  const savedStylesRef = useRef(savedStyles);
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
  const stylePreviewsRef = useRef(new Map<string, ElementStyle | null>());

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
    // Plain wording ("All other text") is often the same in several places ("Зорчигчийн тоо" on the booking bar and in the
    // forms), and the click can't tell which entry drew it: change every entry that shows exactly this wording, so the
    // text that was clicked always changes. Named fields keep changing one at a time.
    const same = field.group === "other"
      ? (indexRef.current.get(normalizeText(savedText(key))) ?? []).filter((other) => fieldByKey.get(other)?.group === "other")
      : [];
    let next = changesRef.current;
    for (const target of new Set([key, ...same])) {
      const item = fieldByKey.get(target);
      if (item) next = stageText(next, target, value, savedText(target), item.defaultValue);
    }
    if (JSON.stringify(next.text) !== JSON.stringify(changesRef.current.text)) edit(next);
  }, [edit, fieldByKey, savedText]);

  const commitPhoto = useCallback((key: string, draft: PhotoDraft) => {
    const saved = slotsRef.current.find((slot) => slot.key === key);
    if (saved) edit(stagePhoto(changesRef.current, key, draft, slotValue(saved)));
  }, [edit]);

  const commitStyle = useCallback((target: string | null, style: ElementStyle | null) => {
    if (!target) return;
    stylePreviewsRef.current.delete(target);
    const key = elementStyleKey(stylePage, target);
    const next = stageStyle(changesRef.current, { page: stylePage, target, style: normalizeElementStyle(style) }, savedStylesRef.current[key] ?? null);
    if (JSON.stringify(next.styles) !== JSON.stringify(changesRef.current.styles)) edit(next);
  }, [edit, stylePage]);
  const previewStyle = useCallback((target: string | null, style: ElementStyle | null) => {
    if (!target) return;
    const normalized = normalizeElementStyle(style);
    stylePreviewsRef.current.set(target, normalized);
    const element = document.querySelector<HTMLElement>(styleTargetSelector(target));
    if (element) applyElementStyle(element, normalized);
  }, []);

  // --- Painting the draft onto the page --------------------------------------
  const painted = useRef({ text: new Set<string>(), photos: new Set<string>(), styles: new Set<string>() });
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
      applyPhoto(key, mediaUrl(value.imageKey), value.focalX, value.focalY, locale === "mn" ? value.altMn : value.altEn);
      for (const element of document.querySelectorAll(`[data-ajet-slot="${CSS.escape(key)}"]`)) {
        if (key in draft.photos) element.setAttribute("data-ajet-changed", "true");
        else element.removeAttribute("data-ajet-changed");
      }
    }
    painted.current.photos = new Set(Object.keys(draft.photos));
    const styleTargets = new Set([
      ...initialStyles.filter((rule) => rule.page === stylePage).map((rule) => rule.target),
      ...Object.values(draft.styles).filter((change) => change.page === stylePage).map((change) => change.target),
      ...stylePreviewsRef.current.keys(),
      ...painted.current.styles,
    ]);
    for (const target of styleTargets) {
      const key = elementStyleKey(stylePage, target);
      const pending = draft.styles[key];
      const style = showBefore
        ? savedStylesRef.current[key] ?? null
        : stylePreviewsRef.current.has(target)
          ? stylePreviewsRef.current.get(target) ?? null
          : pending ? pending.style : savedStylesRef.current[key] ?? null;
      const element = document.querySelector<HTMLElement>(styleTargetSelector(target));
      if (!element) continue;
      applyElementStyle(element, style);
      if (pending && !showBefore) element.setAttribute("data-ajet-changed", "true");
      else element.removeAttribute("data-ajet-changed");
    }
    painted.current.styles = new Set(styleTargets);
    paintOrders(showBefore ? savedOrdersRef.current : { ...savedOrdersRef.current, ...draft.order });
  }, [fieldByKey, initialStyles, locale, savedText, stylePage]);
  const paintRef = useRef(paint);

  // Keep the refs current. Done after render (not during it), and before the effects below use them.
  useEffect(() => {
    valuesRef.current = values;
    slotsRef.current = slots;
    compareRef.current = compare;
    indexRef.current = index;
    paintRef.current = paint;
    savedOrdersRef.current = savedOrders;
    savedStylesRef.current = savedStyles;
    savedHiddenRef.current = savedHidden;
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
      prepareUnassignedPhotos(document.body);
      const discovered = discoverPhotoSlots(document.body, slotsRef.current);
      if (discovered.length) {
        const next = [...slotsRef.current, ...discovered];
        slotsRef.current = next;
        setSlots(next);
      }
      bindPhotos(document.body, slotsRef.current);
      assignElementStyleTargets(document.body);
      // A list seen for the first time: the order it was rendered in is the published order. A card added since (the add button)
      // joins the end of its list's published order.
      const found = readOrders();
      const unseen = Object.keys(found).filter((scope) => !(scope in savedOrdersRef.current)
        || found[scope].some((id) => !savedOrdersRef.current[scope].includes(id)));
      if (unseen.length) {
        const next = { ...savedOrdersRef.current, ...Object.fromEntries(unseen.map((scope) => {
          const saved = savedOrdersRef.current[scope] ?? [];
          return [scope, [...saved, ...found[scope].filter((id) => !saved.includes(id))]];
        })) };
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
    window.addEventListener("resize", schedule);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", schedule);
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
    stylePreviewsRef.current.clear();
    paintRef.current();
    setError("");
    setReview(false);
    setPanel({ kind: "text", key, candidates: indexRef.current.get(text) ?? [key], styleTarget: element.getAttribute("data-ajet-style-target") });
  }, []);

  useEffect(() => {
    if (readOnly) return;
    function onClick(event: MouseEvent) {
      if (passThrough.current) {
        passThrough.current = false;
        return;
      }
      const target = event.target;
      if (!(target instanceof Element) || target.closest("[data-ajet-ui]")) return;
      // The text under the pointer. A card's title link is often stretched over the whole card with ::after, so the click reaches
      // the title even on the card's description: then the text whose own box holds the pointer wins.
      const inside = (element: Element) => {
        const rect = element.getBoundingClientRect();
        return event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
      };
      const textAt = (): HTMLElement | null => {
        const direct = target.closest<HTMLElement>(`.${TEXT_CLASS}, .${INPUT_CLASS}`);
        if (direct && inside(direct)) return direct;
        const under = document.elementsFromPoint(event.clientX, event.clientY)
          .map((element) => element.closest<HTMLElement>(`.${TEXT_CLASS}, .${INPUT_CLASS}`))
          .find((element): element is HTMLElement => Boolean(element) && inside(element!) && !element!.closest("[data-ajet-ui]"));
        return under ?? null;
      };
      // Placing the caret inside the text being typed: keep any link around it from being followed.
      if (editing.current?.el.contains(target)) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      // Inside an open pop-up only its text is edited, typed in place (a side panel would sit behind the pop-up): its photos, arrows,
      // close button and backdrop keep working as for visitors.
      const popup = target.closest("dialog[open]");
      if (popup) {
        const text = textAt();
        const key = text?.getAttribute("data-ajet-key");
        if (!text || !key) return;
        event.preventDefault();
        event.stopPropagation();
        startInline(text, key);
        return;
      }
      const photo = target.closest(`.${PHOTO_CLASS}`);
      if (photo) {
        const key = photo.getAttribute("data-ajet-slot");
        if (!key) return;
        event.preventDefault();
        event.stopPropagation();
        stylePreviewsRef.current.clear();
        paintRef.current();
        setError("");
        setReview(false);
        setPanel({ kind: "photo", key, styleTarget: photo.getAttribute("data-ajet-style-target") });
        return;
      }
      // A text whose own box holds the pointer wins over the photo behind a stretched card link.
      const text = textAt();
      const coveredPhoto = !text && target.closest("a.nd-stretch")
        ? document.elementsFromPoint(event.clientX, event.clientY).find((element) => element.classList.contains(PHOTO_CLASS))
        : undefined;
      if (coveredPhoto) {
        const key = coveredPhoto.getAttribute("data-ajet-slot");
        if (key) {
          event.preventDefault();
          event.stopPropagation();
          stylePreviewsRef.current.clear();
          paintRef.current();
          setError("");
          setReview(false);
          setPanel({ kind: "photo", key, styleTarget: coveredPhoto.getAttribute("data-ajet-style-target") });
          return;
        }
      }
      if (!text) {
        // A card whose whole area is a link (stretched over its photo) would otherwise be followed: open the photo underneath.
        const under = document.elementsFromPoint(event.clientX, event.clientY).find((element) => element.classList.contains(PHOTO_CLASS));
        const key = under?.getAttribute("data-ajet-slot");
        if (!key) return;
        event.preventDefault();
        event.stopPropagation();
        stylePreviewsRef.current.clear();
        paintRef.current();
        setError("");
        setReview(false);
        setPanel({ kind: "photo", key, styleTarget: under?.getAttribute("data-ajet-style-target") ?? null });
        return;
      }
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
    stylePreviewsRef.current.clear();
    setPanel(null);
    setError("");
    paintRef.current(); // a photo preview that was not applied goes back to the draft or the published photo
  }, []);

  // --- Arranging cards and sections ------------------------------------------
  const setOrder = useCallback((scope: string, ids: string[]) => stageOrder(changesRef.current, scope, ids, savedOrdersRef.current[scope] ?? ids), []);
  const moveOrder = useCallback((scope: string, ids: string[]) => edit(setOrder(scope, ids)), [edit, setOrder]);
  const dragStart = useCallback(() => { dragBefore.current = changesRef.current; }, []);
  const dragLive = useCallback((scope: string, ids: string[]) => setDraft(setOrder(scope, ids)), [setDraft, setOrder]);
  const hideOrShow = useCallback((scope: string, id: string) => edit(toggleHidden(changesRef.current, scope, id, savedHiddenRef.current[scope] ?? [])), [edit]);
  const openPopup = useCallback((link: HTMLElement) => {
    finishInline(true);
    passThrough.current = true;
    link.click();
    passThrough.current = false;
  }, [finishInline]);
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
    const done = { text: false, textKeys: [] as string[], photos: [] as string[], order: false, styles: [] as string[], hidden: [] as string[] };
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
      for (const [scope, hidden] of Object.entries(draft.hidden ?? {})) {
        const response = await fetch("/api/admin/layout/visibility", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ scope, hidden }),
        });
        const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (response.ok && data.ok) done.hidden.push(scope);
        else {
          failed = true;
          setError(typeof data.error === "string" ? data.error : editorText(locale, "saveFailed"));
        }
      }
      const contentKeys = Object.keys(draft.text).filter((key) => !fieldByKey.get(key)?.record);
      if (contentKeys.length === 0) done.text = true;
      else {
        const response = await fetch("/api/admin/content", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(contentPayload(locale, draft, contentKeys)),
        });
        const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (response.ok && data.ok) {
          done.text = true;
          done.textKeys.push(...contentKeys);
        }
        else {
          failed = true;
          setError(typeof data.error === "string" ? data.error : editorText(locale, "saveFailed"));
        }
      }
      for (const [key, value] of Object.entries(draft.text)) {
        const field = fieldByKey.get(key);
        const record = field?.record;
        if (!field || !record) continue;
        const response = await fetch("/api/admin/inline-text", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...record, value: value ?? field.defaultValue }),
        });
        const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (response.ok && data.ok) done.textKeys.push(key);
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
      if (Object.keys(draft.styles).length) {
        const response = await fetch("/api/admin/styles", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ changes: Object.values(draft.styles) }),
        });
        const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (response.ok && data.ok) done.styles.push(...Object.keys(draft.styles));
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
    if (done.hidden.length) {
      setSavedHidden((current) => {
        const next = { ...current };
        for (const scope of done.hidden) next[scope] = draft.hidden?.[scope] ?? [];
        savedHiddenRef.current = next;
        return next;
      });
    }
    if (done.textKeys.length) {
      setValues((current) => {
        const next = { ...current };
        for (const key of done.textKeys) next[key] = effectiveText(draft, key, current[key] ?? "", fieldByKey.get(key)?.defaultValue ?? "");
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
    if (done.styles.length) {
      setSavedStyles((current) => {
        const next = { ...current };
        for (const key of done.styles) {
          const change = draft.styles[key];
          if (change?.style) next[key] = change.style;
          else delete next[key];
        }
        savedStylesRef.current = next;
        return next;
      });
    }
    const left = afterPublish(draft, {
      ...done,
      text: done.text && done.textKeys.length === Object.keys(draft.text).filter((key) => !fieldByKey.get(key)?.record).length,
      textKeys: done.textKeys,
    });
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
    ...Object.entries(changes.hidden ?? {}).map(([scope, ids]): ChangeRow => {
      const before = savedHidden[scope] ?? [];
      return {
        kind: "hidden", key: scope, label: listLabel(locale, scope),
        before: before.map((id) => itemLabel(scope, id)),
        after: [
          ...ids.filter((id) => !before.includes(id)).map((id) => `${editorText(locale, "hiddenChange")}: ${itemLabel(scope, id)}`),
          ...before.filter((id) => !ids.includes(id)).map((id) => `${editorText(locale, "shownChange")}: ${itemLabel(scope, id)}`),
        ],
      };
    }),
    ...Object.entries(changes.styles).map(([key, change]): ChangeRow => {
      const targetName = change.target.split(":").slice(1, -1).join(":");
      return {
        kind: "style",
        key,
        page: change.page,
        target: change.target,
        label: `${editorText(locale, change.target.startsWith("text:") ? "textStyle" : "imageStyle")} · ${targetName}`,
        before: styleSummary(locale, savedStyles[key] ?? null),
        after: styleSummary(locale, change.style),
      };
    }),
  ];
  const jump = (row: ChangeRow) => {
    const selector = row.kind === "style" ? styleTargetSelector(row.target)
      : row.kind === "text" ? `[data-ajet-key="${CSS.escape(row.key)}"]`
      : row.kind === "order" || row.kind === "hidden" ? `[data-ajet-list="${CSS.escape(row.key)}"]` : `[data-ajet-slot="${CSS.escape(row.key)}"]`;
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
  const panelStyleTarget = panel?.styleTarget ?? null;
  const panelStyleKey = panelStyleTarget ? elementStyleKey(stylePage, panelStyleTarget) : "";
  const panelStyle = panelStyleTarget && panelStyleKey in changes.styles
    ? changes.styles[panelStyleKey].style
    : savedStyles[panelStyleKey] ?? null;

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
          hidden={{ ...savedHidden, ...(changes.hidden ?? {}) }}
          onToggleHidden={hideOrShow}
          canAdd={(scope) => Boolean(homeCardListOf(scope))}
          onAdd={(scope) => {
            const list = homeCardListOf(scope);
            if (!list) return;
            finishInline(true);
            setReview(false);
            setError("");
            setPanel({ kind: "add", scope, list });
          }}
          onOpen={openPopup}
        />
      )}

      {panel?.kind === "add" && (
        <AddPanel
          key={panel.scope}
          locale={locale}
          list={panel.list}
          scope={panel.scope}
          onClose={() => setPanel(null)}
          onAdded={() => { setPanel(null); setNotice(editorText(locale, "added")); router.refresh(); }}
        />
      )}

      {review && <ChangesPanel locale={locale} rows={rows} onJump={jump} onRevert={revert} onClose={() => setReview(false)} />}

      {field && (
        <TextPanel
          key={`${field.key}:${panelStyleTarget ?? ""}`}
          locale={locale}
          field={field}
          candidates={candidates}
          saving={publishing}
          error={error}
          styleTarget={panelStyleTarget}
          style={panelStyle}
          onChoose={(key) => setPanel({
            kind: "text",
            key,
            candidates: panel?.kind === "text" ? panel.candidates : [key],
            styleTarget: panel?.kind === "text" ? panel.styleTarget : null,
          })}
          onStylePreview={(style) => previewStyle(panelStyleTarget, style)}
          onSave={(value, style) => { commitText(field.key, value); commitStyle(panelStyleTarget, style); setPanel(null); }}
          onClose={closePanel}
        />
      )}

      {slot && (
        <PhotoPanel
          key={slot.key}
          locale={locale}
          slot={slot}
          saving={publishing}
          error={error}
          styleTarget={panelStyleTarget}
          style={panelStyle}
          onPreview={(draft) => applyPhoto(slot.key, mediaUrl(draft.imageKey), draft.focalX, draft.focalY, locale === "mn" ? draft.altMn : draft.altEn)}
          onStylePreview={(style) => previewStyle(panelStyleTarget, style)}
          onSave={(draft, style) => { commitPhoto(slot.key, draft); commitStyle(panelStyleTarget, style); setPanel(null); }}
          onClose={closePanel}
        />
      )}

      {(notice || (error && !panel)) && (
        <p className={`ajet-toast${error && !panel ? " ajet-toast--error" : ""}`} data-ajet-ui role={error && !panel ? "alert" : "status"}>{error && !panel ? error : notice}</p>
      )}
    </>
  );
}
