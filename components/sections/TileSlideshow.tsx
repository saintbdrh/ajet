"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLoadedSlides } from "@/lib/use-loaded-slides";

/**
 * The photo of a Services card as a quiet automatic slideshow: it cross-fades to the next photo every few seconds, with no controls.
 * Cards start at different moments (`delayMs`) so they do not all change together. It only runs while the card is on screen and the
 * page is visible, and never for visitors who prefer reduced motion (they see the first photo).
 */
export default function TileSlideshow({ images, alt, className, style, intervalMs = 5200, delayMs = 0 }: {
  images: string[]; alt: string; className: string; style?: CSSProperties; intervalMs?: number; delayMs?: number;
}) {
  const [active, setActive] = useState(0);
  const root = useRef<HTMLSpanElement>(null);
  const count = images.length;
  const loaded = useLoadedSlides(active, count);

  useEffect(() => {
    const element = root.current;
    if (!element || count < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let visible = false;
    let timer = 0;
    const observer = new IntersectionObserver((entries) => { visible = entries.some((entry) => entry.isIntersecting); }, { threshold: 0.2 });
    observer.observe(element);
    const start = window.setTimeout(() => {
      timer = window.setInterval(() => { if (!document.hidden && visible) setActive((value) => (value + 1) % count); }, intervalMs);
    }, delayMs);
    return () => { observer.disconnect(); window.clearTimeout(start); window.clearInterval(timer); };
  }, [count, intervalMs, delayMs]);

  return (
    <span ref={root} className="tile-show">
      {images.map((src, index) => loaded.has(index) && (
        <img key={src} className={`${className} tile-show__photo${index === active ? " is-active" : ""}`} src={src} style={style}
          alt={index === 0 ? alt : ""} aria-hidden={index !== 0} width="1200" height="1500" loading="lazy" />
      ))}
    </span>
  );
}
