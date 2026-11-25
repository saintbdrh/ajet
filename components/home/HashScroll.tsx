"use client";

import { useEffect } from "react";

/**
 * Opening the home page with a hash (/mn#fleet) should land on that section. The browser jumps once, but the page keeps
 * growing as photos and sections load, so the section moves. This jumps again a few times while the page settles, and stops
 * the moment the visitor scrolls, so it never fights them. Back/forward and in-page clicks use the browser's own behaviour.
 */
export default function HashScroll() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    let stopped = false;
    const stop = () => { stopped = true; };
    const go = () => { if (!stopped) document.getElementById(id)?.scrollIntoView({ behavior: "instant" as ScrollBehavior }); };
    const events = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    events.forEach((name) => window.addEventListener(name, stop, { once: true, passive: true }));
    go();
    window.addEventListener("load", go);
    const timers = [250, 700, 1500, 3000].map((delay) => window.setTimeout(go, delay));
    return () => {
      stopped = true;
      timers.forEach(window.clearTimeout);
      window.removeEventListener("load", go);
      events.forEach((name) => window.removeEventListener(name, stop));
    };
  }, []);
  return null;
}
