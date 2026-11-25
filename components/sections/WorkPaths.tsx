"use client";

import { useState, type ReactNode } from "react";

/**
 * Work With Us on the home page: three equal cards (job seekers, partners, investors). Each card's button opens its form below the
 * row at full width; pressing it again, or another card, changes or closes it. The forms are the existing ones, unchanged.
 */
export default function WorkPaths({ paths, closeLabel }: {
  paths: { id: string; title: string; intro: string; open: string; panel: ReactNode }[]; closeLabel: string;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const current = paths.find((path) => path.id === open);
  return (
    <div className="work-paths">
      <div className="work-paths__cards">
        {paths.map((path) => (
          <article key={path.id} id={path.id} className={`work-card${open === path.id ? " is-open" : ""}`}>
            <h3>{path.title}</h3>
            <p>{path.intro}</p>
            <button type="button" className="fig-button fig-button--outline" aria-expanded={open === path.id} aria-controls="work-panel"
              onClick={() => setOpen(open === path.id ? null : path.id)}>{open === path.id ? closeLabel : path.open}</button>
          </article>
        ))}
      </div>
      <div id="work-panel" className="work-paths__panel" hidden={!current}>
        {/* Every form stays mounted, so what someone typed is kept when they look at another card. */}
        {paths.map((path) => <div key={path.id} hidden={path.id !== open}>{path.panel}</div>)}
      </div>
    </div>
  );
}
