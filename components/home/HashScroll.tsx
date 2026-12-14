"use client";

import { useEffect } from "react";

/**
 * Opening the home page with a hash (/mn#fleet) should land on that section. Hashes targeting a service disclosure open it first.
 * The page keeps growing as photos and sections load, so the target can move; repeat the initial jump until the visitor scrolls.
 */
export default function HashScroll() {
  useEffect(() => {
    let stopped = false;
    const stop = () => { stopped = true; };
    const scrollToHash = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id) return;
      const target = document.getElementById(id);
      if (target instanceof HTMLDetailsElement) target.open = true;
      target?.scrollIntoView({ behavior: "instant" as ScrollBehavior });
    };
    const go = () => { if (!stopped) scrollToHash(); };
    const onHashChange = () => { stopped = false; scrollToHash(); };
    window.addEventListener("hashchange", onHashChange);
    if (!window.location.hash) return () => window.removeEventListener("hashchange", onHashChange);

    const events = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    events.forEach((name) => window.addEventListener(name, stop, { once: true, passive: true }));
    go();
    window.addEventListener("load", go);
    const timers = [250, 700, 1500, 3000].map((delay) => window.setTimeout(go, delay));
    return () => {
      stopped = true;
      timers.forEach(window.clearTimeout);
      window.removeEventListener("load", go);
      window.removeEventListener("hashchange", onHashChange);
      events.forEach((name) => window.removeEventListener(name, stop));
    };
  }, []);
  return null;
}
