"use client";

import { useEffect, useRef, useState } from "react";

export type Slide = { src: string; alt: string; title: string; href: string };

/**
 * An automatic slideshow of the charter services: one photo at a time, fading to the next every few seconds, with the service name
 * on the Figma photo-card gradient. It pauses while the pointer or keyboard focus is on it and while the page is hidden, never
 * starts for visitors who prefer reduced motion (they step through with the arrows and dots), and every slide links to its service.
 */
export default function CharterSlideshow({ slides, label, prevLabel, nextLabel, goLabel, intervalMs = 5000 }: {
  slides: Slide[]; label: string; prevLabel: string; nextLabel: string; goLabel: string; intervalMs?: number;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [hidden, setHidden] = useState(false);
  const root = useRef<HTMLDivElement>(null);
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
  return (
    <div
      ref={root}
      className="charter-show"
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => { if (!root.current?.contains(event.relatedTarget as Node)) setPaused(false); }}
    >
      {slides.map((slide, position) => (
        <a
          key={slide.href}
          className={`charter-show__slide${position === index ? " is-active" : ""}`}
          href={slide.href}
          aria-hidden={position !== index}
          tabIndex={position === index ? 0 : -1}
          aria-label={`${goLabel}: ${slide.title}`}
        >
          <img src={slide.src} alt={slide.alt} width="1600" height="900" loading={position === 0 ? "eager" : "lazy"} />
          <span className="charter-show__caption">{slide.title}</span>
        </a>
      ))}
      {count > 1 && (
        <>
          <button type="button" className="fig-aircraft__arrow fig-aircraft__arrow--prev" aria-label={prevLabel} onClick={() => move(-1)}>‹</button>
          <button type="button" className="fig-aircraft__arrow fig-aircraft__arrow--next" aria-label={nextLabel} onClick={() => move(1)}>›</button>
          <div className="charter-show__dots">
            {slides.map((slide, position) => (
              <button key={slide.href} type="button" aria-label={slide.title} aria-current={position === index ? "true" : undefined} onClick={() => setIndex(position)} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
