"use client";

import { useEffect, useRef, useState } from "react";

export type Stat = { value: string; label: string };

// "25+" -> prefix "", number 25, suffix "+"; "1,500+" -> number 1500 written with a thousands separator; "100%" -> 100 and "%".
function split(value: string) {
  const match = /^([^\d]*)([\d][\d,]*(?:\.\d+)?)(.*)$/.exec(value.trim());
  if (!match) return null;
  const target = Number(match[2].replaceAll(",", ""));
  return Number.isFinite(target) ? { prefix: match[1], target, suffix: match[3], grouped: match[2].includes(","), decimals: (match[2].split(".")[1] ?? "").length } : null;
}

function Counter({ value, run }: { value: string; run: boolean }) {
  const parts = split(value);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!run || !parts) return;
    const started = performance.now();
    const duration = 1500;
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / duration);
      setShown(parts.target * (1 - Math.pow(1 - progress, 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, value]);
  if (!parts) return <>{value}</>;
  const current = run ? shown : 0;
  const text = current.toLocaleString("en-US", { minimumFractionDigits: parts.decimals, maximumFractionDigits: parts.decimals, useGrouping: parts.grouped });
  return <>{parts.prefix}{text}{parts.suffix}</>;
}

/**
 * The key numbers of the company, each counting up once when the section scrolls into view. Without JavaScript, or for visitors who
 * prefer reduced motion, the final numbers are simply shown. A number is only shown when it was supplied: the page passes nothing
 * for a fact nobody has filled in.
 */
export default function AnimatedStats({ stats, label }: { stats: Stat[]; label: string }) {
  const root = useRef<HTMLElement>(null);
  const [run, setRun] = useState(false);
  const [still, setStill] = useState(true);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !("IntersectionObserver" in window)) { setRun(true); setStill(true); return; }
    setStill(false);
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { setRun(true); observer.disconnect(); }
    }, { threshold: 0.35 });
    if (root.current) observer.observe(root.current);
    return () => observer.disconnect();
  }, []);

  if (stats.length === 0) return null;
  return (
    <section ref={root} className="fig-section fig-facts animated-stats" aria-label={label}>
      <div className="fig-wrap">
        <dl className="fig-facts__grid">
          {stats.map((stat) => (
            <div key={stat.label}>
              {/* Screen readers always get the final number, not the counting one. */}
              <dt aria-label={stat.value}><span aria-hidden="true">{still ? stat.value : <Counter value={stat.value} run={run} />}</span></dt>
              <dd>{stat.label}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
