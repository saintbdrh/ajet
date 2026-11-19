"use client";

import Link from "next/link";
import { useState } from "react";

export type SlideAircraft = { id: string; name: string; desc: string };
/** The editable background photo (see lib/photos.ts photoProps). */
type PhotoAttrs = { src: string; alt: string; style: React.CSSProperties; "data-slot": string };

/** Home "Airbus EC145" band (Figma): one aircraft at a time over the mountain photograph. */
export default function AircraftSlider({ photo, aircraft, bookLabel, quoteHref, prevLabel, nextLabel }: {
  photo: PhotoAttrs; aircraft: SlideAircraft[]; bookLabel: string; quoteHref: string; prevLabel: string; nextLabel: string;
}) {
  const bookHref = (item: SlideAircraft) => `${quoteHref}?service=charter&aircraft=${encodeURIComponent(item.name)}`;
  const [index, setIndex] = useState(0);
  const current = aircraft[index];
  const many = aircraft.length > 1;
  const move = (step: number) => setIndex((value) => (value + step + aircraft.length) % aircraft.length);
  return (
    <section className="fig-aircraft" aria-roledescription="carousel" aria-label={current.name}>
      <img className="fig-aircraft__photo" {...photo} alt={photo.alt} width="2400" height="1292" loading="lazy" />
      <div className="fig-wrap fig-aircraft__copy" aria-live="polite">
        <h2>{current.name}</h2>
        <p>{current.desc}</p>
        <Link className="fig-button fig-button--light" href={bookHref(current)}>{bookLabel}</Link>
      </div>
      {many && <button type="button" className="fig-aircraft__arrow fig-aircraft__arrow--prev" aria-label={prevLabel} onClick={() => move(-1)}>‹</button>}
      {many && <button type="button" className="fig-aircraft__arrow fig-aircraft__arrow--next" aria-label={nextLabel} onClick={() => move(1)}>›</button>}
      <div className="fig-aircraft__rule" aria-hidden="true"><img src="/img/brand/ajet-symbol.svg" alt="" width="34" height="24" /></div>
    </section>
  );
}
