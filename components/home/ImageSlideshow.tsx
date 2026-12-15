"use client";

import { useState, type CSSProperties } from "react";
import styles from "@/components/home/ImageSlideshow.module.css";

export type SlideshowImage = {
  src: string;
  alt: string;
  srcSet?: string;
  style?: CSSProperties;
  slot?: string;
};

// The photos at the top of a pop-up. They change only when a visitor presses an arrow; cards and panels on the page show one photo.
export default function ImageSlideshow({
  images,
  labels,
  className = "",
  imageClassName = "",
}: {
  images: SlideshowImage[];
  labels: { previous: string; next: string };
  className?: string;
  imageClassName?: string;
}) {
  const [active, setActive] = useState(0);
  const count = images.length;

  if (count === 0) return null;
  const go = (direction: -1 | 1) => setActive((index) => (index + direction + count) % count);
  const current = images[active % count];

  return (
    <div className={`${styles.slideshow} ${className}`.trim()} aria-roledescription="carousel">
      <img key={current.src} className={`${styles.image} ${imageClassName}`.trim()} src={current.src} srcSet={current.srcSet}
        alt={current.alt} loading="lazy" decoding="async" style={current.style} data-slot={current.slot} />
      {count > 1 && (
        <>
          <button className={`${styles.control} ${styles.previous}`} type="button" aria-label={labels.previous} onClick={() => go(-1)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
          </button>
          <button className={`${styles.control} ${styles.next}`} type="button" aria-label={labels.next} onClick={() => go(1)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
          </button>
        </>
      )}
    </div>
  );
}
