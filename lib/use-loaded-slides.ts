"use client";

import { useEffect, useState } from "react";

/**
 * Which slides of a cross-fading slideshow to put on the page: the one on show, the next one (so the fade has it ready) and, with
 * `previous`, the one a "back" arrow goes to, plus every slide shown before, so returning to one is instant. The slides are stacked
 * in one place, so `loading="lazy"` alone fetched every photo the moment the slideshow came near the screen.
 */
export function useLoadedSlides(active: number, count: number, { previous = false }: { previous?: boolean } = {}): ReadonlySet<number> {
  const [loaded, setLoaded] = useState<ReadonlySet<number>>(() => new Set(wantedSlides(0, count, previous)));
  useEffect(() => {
    setLoaded((value) => {
      const missing = wantedSlides(active, count, previous).filter((index) => !value.has(index));
      return missing.length ? new Set([...value, ...missing]) : value;
    });
  }, [active, count, previous]);
  return loaded;
}

function wantedSlides(active: number, count: number, previous: boolean): number[] {
  if (count < 1) return [];
  const list = [active % count, (active + 1) % count];
  if (previous) list.push((active - 1 + count) % count);
  return list;
}
