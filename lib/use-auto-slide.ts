"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * Slides a horizontal scrolling row on its own: one card to the right every few seconds, back to the start after the last one.
 * It waits while the pointer or keyboard focus is in the row, while `paused` is true (for example a product's details are open),
 * while the page is hidden, and never runs for visitors who prefer reduced motion. Visitors can still swipe or scroll it themselves.
 */
/**
 * `loop`: the number of real cards when the row repeats them after the last real one (copies marked aria-hidden). The row then
 * always moves forward: once it has slid past the real cards it jumps back by exactly that width, which looks identical, so a
 * row of a few cards keeps sliding instead of stopping at its end.
 */
export function useAutoSlide(track: RefObject<HTMLElement | null>, { interval = 3800, paused = false, loop }: { interval?: number; paused?: boolean; loop?: number } = {}) {
  const [holding, setHolding] = useState(false);

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const hold = () => setHolding(true);
    const release = () => setHolding(false);
    const leaveFocus = (event: FocusEvent) => { if (!element.contains(event.relatedTarget as Node | null)) setHolding(false); };
    element.addEventListener("pointerenter", hold);
    element.addEventListener("pointerleave", release);
    element.addEventListener("focusin", hold);
    element.addEventListener("focusout", leaveFocus);
    return () => {
      element.removeEventListener("pointerenter", hold);
      element.removeEventListener("pointerleave", release);
      element.removeEventListener("focusin", hold);
      element.removeEventListener("focusout", leaveFocus);
    };
  }, [track]);

  useEffect(() => {
    const element = track.current;
    if (!element || paused || holding) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      if (loop && element.children.length > loop) {
        const first = element.children[0] as HTMLElement;
        const step = (element.children[1] as HTMLElement | undefined)?.offsetLeft ?? 0;
        const span = (element.children[loop] as HTMLElement).offsetLeft - first.offsetLeft;
        const width = step - first.offsetLeft;
        if (span <= 0 || width <= 0) return;
        // Past the real cards: jump back by their width (the copies look the same), then slide one card on.
        if (element.scrollLeft >= span - 2) element.scrollTo({ left: element.scrollLeft - span, behavior: "instant" });
        element.scrollTo({ left: element.scrollLeft + width, behavior: "smooth" });
        return;
      }
      const max = element.scrollWidth - element.clientWidth;
      if (max <= 4) return;
      const first = element.firstElementChild as HTMLElement | null;
      const gap = parseFloat(getComputedStyle(element).columnGap || "0") || 0;
      const step = (first?.getBoundingClientRect().width ?? element.clientWidth) + gap;
      // Back to the start only once the row is already at its end; otherwise one card on (or to the end, if less than a card is left).
      const next = element.scrollLeft >= max - 4 ? 0 : Math.min(max, element.scrollLeft + step);
      element.scrollTo({ left: next, behavior: "smooth" });
    }, interval);
    return () => window.clearInterval(timer);
  }, [track, paused, holding, interval, loop]);
}
