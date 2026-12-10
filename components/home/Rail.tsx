"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// A row of cards that slides sideways: touch and trackpad swipe, mouse drag, the arrow buttons beside the heading (one card a press),
// and a thin line under the row that shows where you are. The cards snap into place; a drag never opens the card it ends on.

export default function Rail({ heading, prev, next, label, children }: { heading: ReactNode; prev: string; next: string; label: string; children: ReactNode }) {
  const row = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const [bar, setBar] = useState({ left: 0, width: 100 });
  const drag = useRef<{ x: number; scroll: number; moved: boolean } | null>(null);

  useEffect(() => {
    const element = row.current;
    if (!element) return;
    const update = () => {
      const max = element.scrollWidth - element.clientWidth;
      setEdges({ start: element.scrollLeft <= 2, end: element.scrollLeft >= max - 2 });
      const width = Math.min(100, (element.clientWidth / element.scrollWidth) * 100);
      setBar({ width, left: max > 0 ? (element.scrollLeft / max) * (100 - width) : 0 });
    };
    update();
    element.addEventListener("scroll", update, { passive: true });
    const resize = new ResizeObserver(update);
    resize.observe(element);
    return () => { element.removeEventListener("scroll", update); resize.disconnect(); };
  }, []);

  function step(direction: 1 | -1) {
    const element = row.current;
    const card = element?.querySelector("li");
    if (!element || !card) return;
    const gap = parseFloat(getComputedStyle(element).columnGap) || 0;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollBy({ left: direction * (card.getBoundingClientRect().width + gap), behavior: reduce ? "auto" : "smooth" });
  }

  const arrow = (direction: 1 | -1) => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={direction === 1 ? "M5 12h14M13 6l6 6-6 6" : "M19 12H5M11 6l-6 6 6 6"} />
    </svg>
  );

  return (
    <div className="nd-rail">
      <div className="fig-wrap nd-rail__head">
        {heading}
        <div className="nd-rail__nav">
          <button type="button" aria-label={prev} disabled={edges.start} onClick={() => step(-1)}>{arrow(-1)}</button>
          <button type="button" aria-label={next} disabled={edges.end} onClick={() => step(1)}>{arrow(1)}</button>
        </div>
      </div>
      <ul ref={row} className="nd-destinations__row" aria-label={label}
        onPointerDown={(event) => {
          if (event.pointerType !== "mouse" || event.button !== 0 || !row.current) return;
          drag.current = { x: event.clientX, scroll: row.current.scrollLeft, moved: false };
        }}
        onPointerMove={(event) => {
          const element = row.current, state = drag.current;
          if (!element || !state) return;
          const dx = event.clientX - state.x;
          if (!state.moved && Math.abs(dx) < 6) return;
          if (!state.moved) { state.moved = true; element.setPointerCapture(event.pointerId); element.dataset.dragging = "true"; }
          element.scrollLeft = state.scroll - dx;
        }}
        onPointerUp={(event) => {
          const element = row.current, state = drag.current;
          drag.current = null;
          if (!element || !state?.moved) return;
          element.releasePointerCapture(event.pointerId);
          delete element.dataset.dragging;
          // Settle on the nearest card, and swallow the click that ends the drag.
          const card = element.querySelector("li");
          const gap = parseFloat(getComputedStyle(element).columnGap) || 0;
          const size = card ? card.getBoundingClientRect().width + gap : 1;
          element.scrollTo({ left: Math.round(element.scrollLeft / size) * size, behavior: "smooth" });
          const swallow = (click: MouseEvent) => { click.preventDefault(); click.stopPropagation(); };
          element.addEventListener("click", swallow, { capture: true, once: true });
          window.setTimeout(() => element.removeEventListener("click", swallow, { capture: true }), 0);
        }}
        onPointerCancel={() => { drag.current = null; if (row.current) delete row.current.dataset.dragging; }}>
        {children}
      </ul>
      <div className="fig-wrap" aria-hidden="true">
        <div className="nd-rail__progress"><span style={{ width: `${bar.width}%`, left: `${bar.left}%` }} /></div>
      </div>
    </div>
  );
}
