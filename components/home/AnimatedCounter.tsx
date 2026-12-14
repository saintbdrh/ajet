"use client";

import { useEffect, useState } from "react";

// "25+" -> prefix "", number 25, suffix "+"; "2,500+" -> 2500 written with a thousands separator; "100%" -> 100 and "%".
// A value without a number ("Safety First") or with words before it ("Airbus EC145", a name) is not a counter and is shown as it is.
function splitFigure(value: string) {
  const match = /^([^\d\p{L}]*)([\d][\d,]*(?:\.\d+)?)(.*)$/u.exec(value.trim());
  if (!match) return null;
  const target = Number(match[2].replaceAll(",", ""));
  return Number.isFinite(target) ? { prefix: match[1], target, suffix: match[3], grouped: match[2].includes(","), decimals: (match[2].split(".")[1] ?? "").length } : null;
}

/** Counts a figure up from zero over 1.5 s once `run` turns true (eased out). Text values are shown unchanged. */
export default function AnimatedCounter({ value, run, duration = 1500 }: { value: string; run: boolean; duration?: number }) {
  const parts = splitFigure(value);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!run || !parts) return;
    const started = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / duration);
      setShown(parts.target * (1 - Math.pow(1 - progress, 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, value, duration]);
  if (!parts) return <>{value}</>;
  const current = run ? shown : 0;
  const text = current.toLocaleString("en-US", { minimumFractionDigits: parts.decimals, maximumFractionDigits: parts.decimals, useGrouping: parts.grouped });
  return <>{parts.prefix}{text}{parts.suffix}</>;
}
