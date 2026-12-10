// Motion system (December 2026). One curve and three durations, shared with CSS (app/tokens.css: --ajet-ease, --ajet-dur-*).
// The rules themselves live in the "Motion" section at the end of app/identity.css. Browser-only helpers; safe to import from
// client components (no server imports).

export const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
export const DURATION = { fast: 150, base: 300, slow: 450 } as const;
/** How long a submit button shows its check and "Sent" before the form moves on. */
export const SUCCESS_HOLD_MS = 1400;
/** How long a copy button shows "Copied". */
export const COPIED_HOLD_MS = 1500;

/** Features that add new UI. Off unless the build sets the variable to 1 (NEXT_PUBLIC_*, read at build time). */
export const features = {
  /** Mobile floating contact button: Call, Messenger, Request a quote (components/PlusMenu.tsx). */
  plusMenu: process.env.NEXT_PUBLIC_FEATURE_PLUS_MENU === "1",
  /** Mobile bottom pill "Menu · Request a quote" that opens the full menu (components/SiteHeader.tsx). */
  pillNav: process.env.NEXT_PUBLIC_FEATURE_PILL_NAV === "1",
} as const;

export const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Shakes an element once (3 cycles, 6px, 300ms). Never on its own: the error text is always shown as well. Skipped for reduced motion. */
export function shake(element: HTMLElement | null | undefined) {
  if (!element || reducedMotion()) return;
  element.classList.remove("is-shaking");
  void (element as HTMLElement).offsetWidth; // restart the animation when it shakes twice in a row
  element.classList.add("is-shaking");
  element.addEventListener("animationend", () => element.classList.remove("is-shaking"), { once: true });
}

const focusable = "input:not([type=hidden]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [href], [tabindex]:not([tabindex='-1'])";

/** After a failed submit: shakes every marked field (data-invalid / aria-invalid) in `scope` and moves focus to the first one. */
export function flagInvalid(scope: HTMLElement | null | undefined, selector = "[data-invalid], [aria-invalid='true']") {
  if (!scope) return;
  requestAnimationFrame(() => {
    const marked = [...scope.querySelectorAll<HTMLElement>(selector)];
    marked.forEach(shake);
    const first = marked[0];
    if (!first) return;
    const target = first.matches(focusable) ? first : first.querySelector<HTMLElement>(focusable);
    target?.focus({ preventScroll: true });
    (target ?? first).scrollIntoView({ block: "center", behavior: reducedMotion() ? "auto" : "smooth" });
  });
}

/** Copies text to the clipboard; falls back to a hidden textarea where the Clipboard API is missing or refused. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
    document.body.appendChild(area);
    area.select();
    let done = false;
    try { done = document.execCommand("copy"); } catch { done = false; }
    area.remove();
    return done;
  }
}
