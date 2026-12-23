"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useBrowserValue } from "@/lib/use-browser-value";
import { createPortal } from "react-dom";
import { isLayoutScope, moveItem } from "@/lib/layout-order";
import { pageScale } from "@/lib/page-scale";
import type { TextLocale } from "@/lib/i18n";
import { itemLabel, itemsOf, listsOnPage } from "./reorder";
import { editorText } from "./strings";

type Handle = { scope: string; id: string; label: string; top: number; left: number; index: number; count: number; vertical: boolean; hidden: boolean; canHide: boolean };
type Spot = { key: string; top: number; left: number };

type Props = {
  locale: TextLocale;
  /** The order each list shows right now (draft over saved). */
  orders: Record<string, string[]>;
  /** Bumped whenever the order is painted, so the handles are measured again. */
  version: string;
  /** A click on an arrow: one undoable step. */
  onMove: (scope: string, ids: string[]) => void;
  /** Dragging: `onDragStart`, many `onDragLive`, then `onDragEnd` makes it one undoable step. */
  onDragStart: () => void;
  onDragLive: (scope: string, ids: string[]) => void;
  onDragEnd: () => void;
  /** What each list hides (draft over saved): those items are faded, and their button shows them again. */
  hidden: Record<string, string[]>;
  onToggleHidden: (scope: string, id: string) => void;
  /** Lists that take new cards get an add button after their last item. */
  canAdd: (scope: string) => boolean;
  onAdd: (scope: string) => void;
  /** A card whose link opens a pop-up (`data-ajet-open`) gets an Open button: clicks on the page edit, so it needs its own way in. */
  onOpen: (link: HTMLElement) => void;
};

const OPENER = "[data-ajet-open]";

/**
 * Move handles on every card or section that can be arranged: a grip to drag it, and arrows for one step
 * earlier or later (also usable with the keyboard). Drawn in a portal above the page, because the
 * page's own elements belong to React; the handles follow the items while scrolling.
 */
export default function ReorderLayer({ locale, orders, version, onMove, onDragStart, onDragLive, onDragEnd, hidden, onToggleHidden, canAdd, onAdd, onOpen }: Props) {
  const [handles, setHandles] = useState<Handle[]>([]);
  const [adders, setAdders] = useState<Spot[]>([]);
  const [openers, setOpeners] = useState<(Spot & { link: HTMLElement })[]>([]);
  const hiddenRef = useRef(hidden);
  const canAddRef = useRef(canAdd);
  const [dragging, setDragging] = useState<string | null>(null);
  // The portal only exists in the browser; rendering it on the first pass would not match the server's HTML.
  const mounted = useBrowserValue(() => true, false);
  const ordersRef = useRef(orders);
  const drag = useRef<{ scope: string; id: string } | null>(null);
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    ordersRef.current = orders;
    hiddenRef.current = hidden;
    canAddRef.current = canAdd;
  });

  const measure = useCallback(() => {
    const next: Handle[] = [];
    const nextAdders: Spot[] = [];
    const scale = pageScale();
    const onScreen = (rect: DOMRect) => rect.width >= 24 && rect.height >= 24 && rect.bottom >= 0 && rect.top <= window.innerHeight;
    for (const [scope, list] of listsOnPage()) {
      const order = ordersRef.current[scope] ?? [];
      const items = itemsOf(list);
      const off = new Set(hiddenRef.current[scope] ?? []);
      for (const item of items) item.toggleAttribute("data-ajet-hidden", off.has(item.getAttribute("data-ajet-item") ?? ""));
      if (canAddRef.current(scope)) {
        const rect = list.getBoundingClientRect();
        if (onScreen(rect)) {
          nextAdders.push({
            key: scope,
            // Just under the list, at its start, clear of the last card's text.
            top: Math.max(8, Math.min(rect.bottom + 8, window.innerHeight - 56)) / scale,
            left: Math.max(8, Math.min(rect.left, window.innerWidth - 160)) / scale,
          });
        }
      }
      if (!items.length) continue;
      const rects = items.map((item) => item.getBoundingClientRect());
      // Items stacked on top of each other are moved with up/down arrows, items side by side with left/right.
      const sorted = [...items.keys()].sort((a, b) => (order.indexOf(items[a].getAttribute("data-ajet-item") ?? "") - order.indexOf(items[b].getAttribute("data-ajet-item") ?? "")));
      const first = rects[sorted[0]];
      const second = rects[sorted[1]] ?? first;
      const vertical = items.length < 2 || second.top >= first.bottom - 4;
      items.forEach((item, position) => {
        const rect = rects[position];
        if (!onScreen(rect)) return;
        const id = item.getAttribute("data-ajet-item") ?? "";
        const index = Math.max(0, order.indexOf(id));
        next.push({
          scope, id, label: itemLabel(scope, id), index, count: items.length, vertical, hidden: off.has(id), canHide: isLayoutScope(scope),
          top: Math.max(8, Math.min(rect.top + 10, window.innerHeight - 56)) / scale,
          left: Math.max(8, Math.min(rect.left + 10, window.innerWidth - 150)) / scale,
        });
      });
    }
    setHandles(next);
    setAdders(nextAdders);
    // Open buttons: one per card with a pop-up, at its top right (a dialog that is open covers them).
    const nextOpeners: (Spot & { link: HTMLElement })[] = [];
    const seen = new Set<Element>();
    for (const link of document.querySelectorAll<HTMLElement>(OPENER)) {
      const card = link.closest("li, [data-ajet-item]") ?? link;
      if (seen.has(card) || link.closest("dialog")) continue;
      seen.add(card);
      const rect = card.getBoundingClientRect();
      if (!onScreen(rect)) continue;
      nextOpeners.push({
        key: `${nextOpeners.length}:${link.getAttribute("href") ?? ""}`, link,
        top: Math.max(8, Math.min(rect.top + 10, window.innerHeight - 56)) / scale,
        left: Math.max(8, Math.min(rect.right - 92, window.innerWidth - 100)) / scale,
      });
    }
    setOpeners(nextOpeners);
  }, []);

  useEffect(() => {
    let frame = 0;
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; measure(); });
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [measure, version]);

  // Leaving edit mode takes the fading off.
  useEffect(() => () => { for (const item of document.querySelectorAll("[data-ajet-hidden]")) item.removeAttribute("data-ajet-hidden"); }, []);

  // --- Dragging ---------------------------------------------------------------
  useEffect(() => {
    if (!dragging) return;
    let frame = 0;
    const step = () => {
      const current = drag.current;
      if (!current) return;
      const { x, y } = pointer.current;
      // Near the top or bottom edge the page scrolls, so a card can be dragged a long way.
      if (y < 70) window.scrollBy(0, -16);
      else if (y > window.innerHeight - 110) window.scrollBy(0, 16);
      const list = listsOnPage().get(current.scope);
      const order = ordersRef.current[current.scope] ?? [];
      if (list) {
        const target = itemsOf(list).find((item) => {
          const rect = item.getBoundingClientRect();
          return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
        });
        const targetId = target?.getAttribute("data-ajet-item");
        if (targetId && targetId !== current.id && order.includes(targetId)) onDragLive(current.scope, moveItem(order, current.id, order.indexOf(targetId)));
      }
      frame = requestAnimationFrame(step);
    };
    const onMovePointer = (event: PointerEvent) => { pointer.current = { x: event.clientX, y: event.clientY }; };
    const finish = () => {
      drag.current = null;
      setDragging(null);
      onDragEnd();
    };
    window.addEventListener("pointermove", onMovePointer);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    frame = requestAnimationFrame(step);
    return () => {
      window.removeEventListener("pointermove", onMovePointer);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      cancelAnimationFrame(frame);
    };
  }, [dragging, onDragEnd, onDragLive]);

  const startDrag = (event: React.PointerEvent, handle: Handle) => {
    if (event.button !== 0) return;
    event.preventDefault();
    pointer.current = { x: event.clientX, y: event.clientY };
    drag.current = { scope: handle.scope, id: handle.id };
    onDragStart();
    setDragging(`${handle.scope}:${handle.id}`);
  };

  const step = (handle: Handle, by: -1 | 1) => {
    const order = ordersRef.current[handle.scope] ?? [];
    onMove(handle.scope, moveItem(order, handle.id, order.indexOf(handle.id) + by));
  };

  if (!mounted) return null;
  return createPortal(
    <div className="ajet-order-layer" data-ajet-ui>
      {handles.map((handle) => {
        const key = `${handle.scope}:${handle.id}`;
        return (
          <div
            key={key}
            className={`ajet-order${dragging === key ? " ajet-order--dragging" : ""}`}
            style={{ top: handle.top, left: handle.left }}
            role="group"
            aria-label={`${editorText(locale, "move")}: ${handle.label}`}
          >
            <button type="button" className="ajet-order__grip" onPointerDown={(event) => startDrag(event, handle)} aria-label={`${editorText(locale, "dragToMove")}: ${handle.label}`} title={editorText(locale, "dragToMove")}>⠿</button>
            <button type="button" disabled={handle.index === 0} onClick={() => step(handle, -1)} aria-label={editorText(locale, "moveEarlier")} title={editorText(locale, "moveEarlier")}>{handle.vertical ? "↑" : "←"}</button>
            <button type="button" disabled={handle.index >= handle.count - 1} onClick={() => step(handle, 1)} aria-label={editorText(locale, "moveLater")} title={editorText(locale, "moveLater")}>{handle.vertical ? "↓" : "→"}</button>
            <span className="ajet-order__pos" aria-hidden="true">{handle.index + 1}/{handle.count}</span>
            {handle.canHide && (
              <button type="button" className={`ajet-order__hide${handle.hidden ? " ajet-order__hide--off" : ""}`} onClick={() => onToggleHidden(handle.scope, handle.id)}
                aria-label={`${editorText(locale, handle.hidden ? "showItem" : "hideItem")}: ${handle.label}`} title={editorText(locale, handle.hidden ? "showItem" : "hideItem")}>
                {handle.hidden ? editorText(locale, "showItem") : "✕"}
              </button>
            )}
          </div>
        );
      })}
      {adders.map((spot) => (
        <button key={`add:${spot.key}`} type="button" className="ajet-add" style={{ top: spot.top, left: spot.left }} onClick={() => onAdd(spot.key)}>
          + {editorText(locale, "addItem")}
        </button>
      ))}
      {openers.map((spot) => (
        <button key={`open:${spot.key}`} type="button" className="ajet-open" style={{ top: spot.top, left: spot.left }} onClick={() => onOpen(spot.link)}
          title={editorText(locale, "openPopupHint")}>
          {editorText(locale, "openPopup")} ↗
        </button>
      ))}
    </div>,
    document.body,
  );
}
