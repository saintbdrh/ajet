"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useSwipeClose } from "@/lib/swipe-close";

/** A field's panel: open state, closed by a click outside or Escape (Escape closes the panel only, not the booking pop-up around it). */
export function usePanel() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const element = root.current;
    const outside = (event: MouseEvent) => { if (!element?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault(); event.stopPropagation(); setOpen(false);
      element?.querySelector("button")?.focus({ preventScroll: true });
    };
    document.addEventListener("mousedown", outside);
    element?.addEventListener("keydown", escape);
    return () => { document.removeEventListener("mousedown", outside); element?.removeEventListener("keydown", escape); };
  }, [open]);
  return { open, setOpen, root };
}

/** Phones, tablets held sideways and any tablet used with a finger: the panel is a sheet at the bottom of the screen. */
const SHEET = "(max-width: 760px), (max-width: 1024px) and (max-height: 960px), (max-width: 1366px) and (pointer: coarse)";

/**
 * The box a field opens. On a large screen it stays next to the field. On a phone it is a modal sheet (`:modal` in identity.css): the page
 * behind is dimmed and still, and a tap outside, a swipe down, Escape or Android's Back closes it. It stays above the keyboard. `onExpand`: what a swipe up does.
 */
export function Sheet({ className, label, onClose, onExpand, children }: { className: string; label: string; onClose: () => void; onExpand?: () => void; children: ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  useSwipeClose(box, onExpand);

  useLayoutEffect(() => {
    const element = box.current;
    if (!element || !window.matchMedia(SHEET).matches) return;
    element.removeAttribute("open");
    // The sheet itself takes focus, not its first text box: that would open the keyboard.
    element.setAttribute("autofocus", "");
    element.showModal();
    element.focus({ preventScroll: true });
    const view = window.visualViewport;
    const fit = () => {
      if (!view || view.scale > 1.01) return;
      element.style.setProperty("--keyboard", `${Math.max(0, window.innerHeight - view.height - view.offsetTop)}px`);
      element.style.setProperty("--seen", `${view.height}px`);
    };
    fit();
    view?.addEventListener("resize", fit);
    view?.addEventListener("scroll", fit);
    return () => { view?.removeEventListener("resize", fit); view?.removeEventListener("scroll", fit); element.close(); };
  }, []);

  // In a form the box opens under its field: bring all of it into view, also when it turns into the taller map (another class).
  useLayoutEffect(() => {
    const element = box.current;
    if (element?.closest(".nf") && !element.matches(":modal")) element.scrollIntoView({ block: "nearest" });
  }, [className]);

  return (
    <dialog ref={box} open tabIndex={-1} className={`fp ${className}`} aria-label={label}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget && event.currentTarget.matches(":modal") && event.clientY < event.currentTarget.getBoundingClientRect().top) onClose(); }}>
      <div className="fp-grip" aria-hidden="true" />
      {children}
    </dialog>
  );
}

/** The top row of the hero bar's white panels (Figma "Home - Domestic Flights"): the field's name and a close button. */
export function PanelHead({ title, close, onClose }: { title: string; close: string; onClose: () => void }) {
  return (
    <div className="fp-head">
      <p>{title}</p>
      <button type="button" aria-label={close} onClick={onClose}>
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="m3 3 10 10M13 3 3 13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
      </button>
    </div>
  );
}
