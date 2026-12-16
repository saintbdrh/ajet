import { useEffect, useRef, type RefObject } from "react";

/** Places that use the finger themselves: a wheel, a map, a text box being edited. */
const OWN_TOUCH = ".wheel, .leaflet-container, input[type='range'], input:focus, textarea:focus";

type Swipe = { x: number; y: number; at: number; by: number; way: 0 | 1 | -1; top: boolean; end: boolean };

/**
 * A pop-up that follows the finger, as on an iPhone: pull it down to close it, from anywhere once its content is at the top. `up` says
 * what a pull upwards does when there is nothing left to scroll: "close" (the photo pop-ups) or a function (a sheet opens its full list).
 * It closes through the dialog's own `cancel` event, like Escape, so each pop-up keeps its one way of closing.
 */
export function useSwipeClose(dialog: RefObject<HTMLDialogElement | null>, up?: "close" | (() => void)) {
  const onUp = useRef(up);
  useEffect(() => { onUp.current = up; });
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    let swipe: Swipe | null = null;
    let timer = 0;

    const start = (event: TouchEvent) => {
      const target = event.target as Element;
      swipe = null;
      if (event.touches.length !== 1 || !element.matches(":modal") || target.closest("dialog") !== element || target.closest(OWN_TOUCH)) return;
      let top = true, end = true;
      for (let node: Element | null = target; node && !target.closest(".fp-grip, .fp-head"); node = node === element ? null : node.parentElement) {
        if (node.scrollHeight <= node.clientHeight + 1 || !/auto|scroll/.test(getComputedStyle(node).overflowY)) continue;
        if (node.scrollTop > 0) top = false;
        if (node.scrollTop + node.clientHeight < node.scrollHeight - 1) end = false;
      }
      swipe = { x: event.touches[0].clientX, y: event.touches[0].clientY, at: event.timeStamp, by: 0, way: 0, top, end };
    };
    const move = (event: TouchEvent) => {
      if (!swipe) return;
      const x = event.touches[0].clientX - swipe.x, y = event.touches[0].clientY - swipe.y;
      if (!swipe.way) {
        if (Math.max(Math.abs(x), Math.abs(y)) < 3) return;
        const way = y > 0 ? 1 : -1;
        // Sideways, or content that can still scroll: the finger is not for the pop-up.
        if (Math.abs(x) >= Math.abs(y) || event.touches.length !== 1 || !(way > 0 ? swipe.top : swipe.end && onUp.current)) { swipe = null; return; }
        swipe.way = way;
      }
      if (event.cancelable) event.preventDefault();
      swipe.by = swipe.way > 0 ? Math.max(0, y) : Math.min(0, y);
      if (swipe.way < 0 && onUp.current !== "close") return;
      element.style.transition = "none";
      element.style.translate = `0 ${swipe.by}px`;
    };
    const finish = (event: TouchEvent) => {
      const done = swipe;
      swipe = null;
      if (!done?.way) return;
      const far = Math.abs(done.by);
      const away = event.type === "touchend" && (far > 110 || (far > 30 && far / Math.max(1, event.timeStamp - done.at) > 0.5));
      if (done.way < 0 && typeof onUp.current === "function") { if (away) onUp.current(); return; }
      element.style.transition = "translate 200ms var(--ajet-ease)";
      element.style.translate = away ? `0 ${done.way * 100}vh` : "0 0";
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (away && element.dispatchEvent(new Event("cancel", { cancelable: true }))) element.close();
        element.style.transition = "";
        element.style.translate = "";
      }, 200);
    };

    element.addEventListener("touchstart", start, { passive: true });
    element.addEventListener("touchmove", move, { passive: false });
    element.addEventListener("touchend", finish);
    element.addEventListener("touchcancel", finish);
    return () => {
      window.clearTimeout(timer);
      element.removeEventListener("touchstart", start);
      element.removeEventListener("touchmove", move);
      element.removeEventListener("touchend", finish);
      element.removeEventListener("touchcancel", finish);
    };
  }, [dialog]);
}
