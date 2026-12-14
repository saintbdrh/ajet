"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// A row of cards (home: Popular Flight Destinations, the blog). Wider than a phone it is a plain grid, three to a row, every card in
// view (app/identity.css). On a phone it slides sideways under the finger, the next card peeking in at the edge, with a thin line
// under the row that shows where you are. No arrow buttons, no mouse dragging (the client's choice, December 2026).

export default function Rail({ heading, label, rowClassName = "", children, scrollable = false }: {
  heading: ReactNode; label: string; rowClassName?: string; children: ReactNode; scrollable?: boolean;
}) {
  const row = useRef<HTMLUListElement>(null);
  const [bar, setBar] = useState({ left: 0, width: 100 });

  useEffect(() => {
    const element = row.current;
    if (!element) return;
    const update = () => {
      const max = element.scrollWidth - element.clientWidth;
      const width = Math.min(100, (element.clientWidth / element.scrollWidth) * 100);
      setBar({ width, left: max > 0 ? (element.scrollLeft / max) * (100 - width) : 0 });
    };
    update();
    element.addEventListener("scroll", update, { passive: true });
    const resize = new ResizeObserver(update);
    resize.observe(element);
    return () => { element.removeEventListener("scroll", update); resize.disconnect(); };
  }, []);

  return (
    <div className={`nd-rail${scrollable ? " nd-rail--scrollable" : ""}`}>
      <div className="fig-wrap nd-rail__head">{heading}</div>
      <ul ref={row} className={`${scrollable ? "" : "nd-destinations__row"}${rowClassName ? ` ${rowClassName}` : ""}`} aria-label={label}>{children}</ul>
      <div className="fig-wrap" aria-hidden="true">
        <div className="nd-rail__progress"><span style={{ width: `${bar.width}%`, left: `${bar.left}%` }} /></div>
      </div>
    </div>
  );
}
