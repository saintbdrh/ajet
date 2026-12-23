"use client";

import { useEffect, useRef, useState } from "react";
import AnimatedCounter from "@/components/home/AnimatedCounter";
import { useBrowserValue } from "@/lib/use-browser-value";

/** `wide`: one of the home page's second-row figures (the aircraft and its seats), two to a row. */
/** `field`: the text field the figure's wording comes from, for the on-site editor when several fields share it (data-ajet-field). */
export type Stat = { id?: string; value: string; label: string; wide?: boolean; field?: string };

/**
 * The key numbers of the company, each counting up once when the section scrolls into view. Without JavaScript, or for visitors who
 * prefer reduced motion, the final numbers are simply shown. A number is only shown when it was supplied: the page passes nothing
 * for a fact nobody has filled in. `className` picks the look (the home page uses "company-stats": black, serif, 4 × 2).
 */
/** `list`: the website editor's name for the figures (data-ajet-list), so they can be arranged and hidden there. */
export default function AnimatedStats({ stats, label, id, className, list }: { stats: Stat[]; label: string; id?: string; className?: string; list?: string }) {
  const root = useRef<HTMLElement>(null);
  const [run, setRun] = useState(false);
  const animate = useBrowserValue(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window, false);
  const still = !animate;

  useEffect(() => {
    if (!animate) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { setRun(true); observer.disconnect(); }
    }, { threshold: 0.35 });
    if (root.current) observer.observe(root.current);
    return () => observer.disconnect();
  }, [animate]);

  if (stats.length === 0) return null;
  return (
    <section ref={root} id={id} className={`fig-section fig-facts animated-stats${className ? ` ${className}` : ""}`} aria-label={label}>
      <div className="fig-wrap">
        <dl className="fig-facts__grid" data-ajet-list={list}>
          {stats.map((stat) => (
            <div key={stat.id ?? stat.label} className={stat.wide ? "is-wide" : undefined}
              data-ajet-item={list ? stat.id : undefined} data-ajet-label={list ? `${stat.value} ${stat.label}` : undefined}>
              {/* Screen readers always get the final number, not the counting one. */}
              <dt aria-label={stat.value}><span aria-hidden="true" data-ajet-field={stat.field}>{still ? stat.value : <AnimatedCounter value={stat.value} run={run} />}</span></dt>
              <dd>{stat.label}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
