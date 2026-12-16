"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { pageScale } from "@/lib/page-scale";

/**
 * Slide to confirm (motion item 8): drag the knob to the end of the track to confirm. A plain tap does not confirm (it shows the hint);
 * keyboard and screen readers confirm with Enter or Space on the knob (a click without a pointer). If the action fails, the knob returns.
 */
export default function SlideToConfirm({ label, name, hint, busy, busyLabel, onConfirm }: {
  /** Visible words in the track. */
  label: string;
  /** The knob's accessible name, e.g. "Approve offer". */
  name: string;
  /** How to use it: shown after a tap and read as the knob's description. */
  hint: string;
  busy: boolean;
  busyLabel: string;
  onConfirm: () => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ pointer: number; from: number; moved: boolean } | null>(null);
  // Where the knob is, and how far along the track that is (measured when it moves; refs cannot be read while rendering).
  const [{ x, progress }, setPosition] = useState({ x: 0, progress: 0 });
  const [dragging, setDragging] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [nudge, setNudge] = useState(false);
  const hintId = useId();
  const max = () => (track.current && knob.current ? Math.max(0, track.current.clientWidth - knob.current.offsetWidth - 8) : 0);
  const place = (value: number) => { const end = max(); setPosition({ x: value, progress: end ? value / end : 0 }); };

  function confirm() {
    if (busy || confirmed) return;
    place(max());
    setConfirmed(true);
    onConfirm();
  }

  // The answer failed (busy ended and the slider is still here): the knob goes back to the start for another try.
  const wasBusy = useRef(false);
  useEffect(() => {
    if (wasBusy.current && !busy) { setConfirmed(false); setPosition({ x: 0, progress: 0 }); }
    wasBusy.current = busy;
  }, [busy]);
  useEffect(() => { if (!nudge) return; const timer = window.setTimeout(() => setNudge(false), 1800); return () => window.clearTimeout(timer); }, [nudge]);

  const down = (event: PointerEvent<HTMLButtonElement>) => {
    if (busy || confirmed) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointer: event.clientX, from: x, moved: false };
    setDragging(true);
  };
  const move = (event: PointerEvent<HTMLButtonElement>) => {
    const state = drag.current;
    if (!state) return;
    const delta = (event.clientX - state.pointer) / pageScale();
    if (Math.abs(delta) > 4) state.moved = true;
    place(Math.min(max(), Math.max(0, state.from + delta)));
  };
  const up = () => {
    const state = drag.current;
    drag.current = null;
    setDragging(false);
    if (!state) return;
    if (x >= max() * 0.9 && max() > 0) confirm();
    else { place(0); if (!state.moved) setNudge(true); }
  };

  return (
    <div ref={track} className={`slide-confirm${dragging ? " is-dragging" : ""}`} aria-busy={busy || undefined}
      style={{ "--slide": `${x}px`, "--progress": progress } as CSSProperties}>
      <span className="slide-confirm__fill" aria-hidden="true" />
      <button ref={knob} type="button" className="slide-confirm__knob" aria-label={name} aria-describedby={hintId}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        // Enter, Space and screen readers send a click with no pointer (detail 0): that confirms. A tap is handled by the drag above.
        onClick={(event) => { if (event.detail === 0) confirm(); }}>
        {busy
          ? <span className="slide-confirm__spin" aria-hidden="true" />
          : <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>}
      </button>
      <span className="slide-confirm__label" aria-hidden="true">{busy ? busyLabel : nudge ? hint : label}</span>
      <span id={hintId} className="sr-only">{hint}</span>
      <span className="sr-only" role="status">{busy ? busyLabel : ""}</span>
    </div>
  );
}
