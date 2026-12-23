"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { photoSrcSet } from "@/lib/media";

export type AircraftSpec = { label: string; value: string };
/** A fact of the first panel; `id` is its place in the saved order (layout scope fleet.highlights). */
export type AircraftHighlight = AircraftSpec & { id: string };

/**
 * The aircraft band under the home hero (design of December 2026, "Home - Section 02"): a full-width photograph the arrows move
 * through. The first photo carries the aircraft's name and one line, the others its details as label and value rows. Both end in "Book this aircraft".
 * A thin vertical line and the A-JET mark sit at the right edge, as in the design. Arrow keys and a swipe also move it.
 * It replaced the photo slideshow (FleetSlideshow) in December 2026.
 */
export default function AircraftBand({ title, name, intro, specs, highlights, photos, action, prevLabel, nextLabel }: {
  title: string; name: string; intro: string; specs: AircraftSpec[]; photos: { src: string; alt: string; image?: string; slot?: string; style?: React.CSSProperties }[];
  highlights: AircraftHighlight[];
  action: { href: string; label: string }; prevLabel: string; nextLabel: string;
}) {
  const [index, setIndex] = useState(0);
  const touchX = useRef<number | null>(null);
  // One step per photo (at least the two panels); the first photo has the intro panel, the others the details.
  const count = Math.max(2, photos.length);
  const move = (step: number) => setIndex((value) => (value + step + count) % count);
  const shown = index % photos.length;

  return (
    <section id="fleet" className="nd-aircraft onepage-section" aria-label={title} aria-roledescription="carousel"
      onKeyDown={(event) => { if (event.key === "ArrowRight") move(1); if (event.key === "ArrowLeft") move(-1); }}
      onTouchStart={(event) => { touchX.current = event.touches[0]?.clientX ?? null; }}
      onTouchEnd={(event) => {
        const start = touchX.current; touchX.current = null;
        const end = event.changedTouches[0]?.clientX;
        if (start !== null && end !== undefined && Math.abs(end - start) > 40) move(end < start ? 1 : -1);
      }}>
      {photos.map((item, at) => (
        <img key={item.slot ?? item.src} className="nd-aircraft__photo" src={item.src} srcSet={photoSrcSet(item.image ?? item.src)} style={item.style} data-slot={item.slot} sizes="100vw" alt={at === shown ? item.alt : ""}
          aria-hidden={at !== shown} data-on={at === shown} loading="lazy" width="1600" height="900" />
      ))}
      <div className="nd-aircraft__shade" aria-hidden="true" />
      <div className="fig-wrap nd-aircraft__inner">
        <div className="nd-aircraft__panel" aria-live="polite">
          <h2 className={index === 0 ? "nd-aircraft__name" : "sr-only"}>{name}</h2>
          {index === 0 ? (
            <>
              <p className="nd-aircraft__intro">{intro}</p>
              <dl className="nd-aircraft__highlights" data-ajet-list="fleet.highlights">
                {highlights.map((item) => <div key={item.id} data-ajet-item={item.id} data-ajet-label={`${item.value} ${item.label}`}><dt>{item.value}</dt><dd>{item.label}</dd></div>)}
              </dl>
            </>
          ) : (
            <dl className="nd-aircraft__specs">
              {specs.map((spec) => <div key={spec.label}><dt>{spec.label}</dt><dd>{spec.value}</dd></div>)}
            </dl>
          )}
          {index !== 0 && <Link className="nd-button" href={action.href}>{action.label}</Link>}
        </div>
      </div>
      <button type="button" className="nd-aircraft__arrow nd-aircraft__arrow--prev" aria-label={prevLabel} onClick={() => move(-1)}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="m15 5-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <button type="button" className="nd-aircraft__arrow nd-aircraft__arrow--next" aria-label={nextLabel} onClick={() => move(1)}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <div className="nd-rule" aria-hidden="true"><img src="/img/brand/ajet-symbol.svg" alt="" width="80" height="54" /></div>
    </section>
  );
}
