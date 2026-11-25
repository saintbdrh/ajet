"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";

export type FleetSlide = { src: string; alt: string; style: CSSProperties; "data-slot": string };
export type FleetFact = { value: string; label: string };

/**
 * The Fleet section of the home page: the company's two identical EC145s shown as one aircraft, in a slideshow of real photographs
 * with the details on a quiet panel over it. Photos cross-fade every few seconds; the slideshow waits while the pointer or keyboard
 * focus is on it and while the page is hidden, and never starts for visitors who prefer reduced motion (they use the arrows and dots).
 */
export default function FleetSlideshow({ slides, kicker, name, body, facts, note, action, label, prevLabel, nextLabel, intervalMs = 5000 }: {
  slides: FleetSlide[]; kicker?: string; name: string; body?: string; facts: FleetFact[]; note?: string;
  action: { href: string; label: string }; label: string; prevLabel: string; nextLabel: string; intervalMs?: number;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [hidden, setHidden] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);
  const count = slides.length;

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
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % count), intervalMs);
    return () => window.clearInterval(timer);
  }, [running, count, intervalMs]);

  const move = (step: number) => setIndex((value) => (value + step + count) % count);
  const current = slides[index];
  return (
    <div
      ref={root}
      className="fleet-show"
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => { if (!root.current?.contains(event.relatedTarget as Node)) setPaused(false); }}
      onKeyDown={(event) => { if (event.key === "ArrowRight") move(1); if (event.key === "ArrowLeft") move(-1); }}
    >
      <div
        className="fleet-show__stage"
        onTouchStart={(event) => { touchX.current = event.touches[0]?.clientX ?? null; }}
        onTouchEnd={(event) => {
          const start = touchX.current;
          touchX.current = null;
          const end = event.changedTouches[0]?.clientX;
          if (start !== null && end !== undefined && Math.abs(end - start) > 40) move(end < start ? 1 : -1);
        }}
      >
        {slides.map((slide, position) => (
          <img
            key={slide["data-slot"]}
            className={`fleet-show__photo${position === index ? " is-active" : ""}`}
            src={slide.src}
            alt={position === index ? slide.alt : ""}
            aria-hidden={position !== index}
            style={slide.style}
            data-slot={slide["data-slot"]}
            width="1600"
            height="1000"
            loading={position === 0 ? "eager" : "lazy"}
          />
        ))}
        {count > 1 && (
          <>
            <button type="button" className="fig-aircraft__arrow fig-aircraft__arrow--prev" aria-label={prevLabel} onClick={() => move(-1)}>‹</button>
            <button type="button" className="fig-aircraft__arrow fig-aircraft__arrow--next" aria-label={nextLabel} onClick={() => move(1)}>›</button>
          </>
        )}
        <p className="fleet-show__caption" aria-live="polite">{current?.alt}<span>{index + 1} / {count}</span></p>
      </div>

      <div className="fleet-show__panel">
        {kicker && <p className="fleet-show__kicker">{kicker}</p>}
        <h3>{name}</h3>
        {body && <p className="fleet-show__body">{body}</p>}
        {facts.length > 0 && (
          <dl className="fleet-show__facts">
            {facts.map((fact) => <div key={fact.label}><dt>{fact.value}</dt><dd>{fact.label}</dd></div>)}
          </dl>
        )}
        <Link className="fig-button fig-button--light" href={action.href}>{action.label}</Link>
        {note && <p className="fleet-show__note">{note}</p>}
      </div>

      {count > 1 && (
        <div className="fleet-show__dots">
          {slides.map((slide, position) => (
            <button key={slide["data-slot"]} type="button" aria-label={`${position + 1} / ${count}: ${slide.alt}`} aria-current={position === index ? "true" : undefined} onClick={() => setIndex(position)} />
          ))}
        </div>
      )}
    </div>
  );
}
