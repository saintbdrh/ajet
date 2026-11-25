"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export type RouteStop = { name: string; image: string; alt: string };

/**
 * The Khagiin Khar Lake band: a full-width photo slideshow that follows the route. Every 8 seconds the active location pin moves to the
 * next stop and the background photograph changes with it; the pins already passed are filled in. A pin can be pressed to jump there.
 * It waits while the pointer or keyboard focus is on it and while the page is hidden, and never moves for visitors who prefer reduced
 * motion (they use the pins).
 */
export default function LakeRouteBand({ stops, destIndex, routeLabel, header, children, intervalMs = 8000 }: {
  stops: RouteStop[]; destIndex: number; routeLabel: string; header: ReactNode; children: ReactNode; intervalMs?: number;
}) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [hidden, setHidden] = useState(false);
  const root = useRef<HTMLElement>(null);
  const count = stops.length;

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener("change", sync);
    const visibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", visibility);
    return () => { query.removeEventListener("change", sync); document.removeEventListener("visibilitychange", visibility); };
  }, []);

  const running = count > 1 && !paused && !reduced && !hidden;
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setActive((value) => (value + 1) % count), intervalMs);
    return () => window.clearInterval(timer);
  }, [running, count, intervalMs]);

  return (
    <section
      ref={root}
      id="khagiin-khar"
      className="fig-feature lake-band"
      aria-labelledby="lake-title"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => { if (!root.current?.contains(event.relatedTarget as Node)) setPaused(false); }}
    >
      {stops.map((stop, index) => (
        <img key={`${index}-${stop.image}`} className={`fig-feature__photo lake-band__photo${index === active ? " is-active" : ""}`}
          src={stop.image} alt={index === active ? stop.alt : ""} aria-hidden={index !== active} width="2000" height="1400" loading={index === 0 ? "eager" : "lazy"} />
      ))}
      <div className="fig-wrap fig-feature__copy">
        <div className="lake-band__card">
          {header}
          {/* A slim row of pins; only the current stop lights up, and its name shows underneath. */}
          <ol className="route-pins" aria-label={routeLabel}>
            {stops.map((stop, index) => (
              <li key={`${index}-${stop.name}`} className={[index === destIndex ? "is-dest" : "", index === active ? "is-active" : ""].filter(Boolean).join(" ") || undefined}>
                <button type="button" aria-current={index === active ? "step" : undefined} aria-label={stop.name} title={stop.name} onClick={() => setActive(index)}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11zM12 7.7a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6z" fill="currentColor" fillRule="evenodd" /></svg>
                </button>
              </li>
            ))}
          </ol>
          <p className="route-now" aria-live="polite"><span>{active + 1} / {count}</span> {stops[active]?.name}</p>
          {children}
        </div>
      </div>
    </section>
  );
}
