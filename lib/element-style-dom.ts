import type { ElementStyle } from "@/lib/element-styles";

const STYLE_PROPERTIES = [
  "--ajet-style-text-size",
  "--ajet-style-text-align",
  "--ajet-style-text-weight",
  "--ajet-style-image-width",
  "--ajet-style-image-margin-start",
  "--ajet-style-image-margin-end",
  "--ajet-style-translate",
] as const;

/** Stable within one rendered page: the CMS/photo key plus its occurrence in DOM order. */
export function assignElementStyleTargets(root: HTMLElement): void {
  const counts = new Map<string, number>();
  const targets = [
    ...root.querySelectorAll<HTMLElement>("[data-ajet-key]"),
    ...root.querySelectorAll<HTMLElement>("img[data-slot], video[data-slot]"),
  ].filter((element) => !element.closest("[data-ajet-ui]"));

  for (const element of targets) {
    const textKey = element.getAttribute("data-ajet-key");
    const photoKey = element.getAttribute("data-slot");
    const prefix = textKey ? "text" : "photo";
    const key = textKey ?? photoKey;
    if (!key) continue;
    const countKey = `${prefix}:${key}`;
    const occurrence = counts.get(countKey) ?? 0;
    counts.set(countKey, occurrence + 1);
    element.setAttribute("data-ajet-style-target", `${countKey}:${occurrence}`);
  }
}

export function applyElementStyle(element: HTMLElement, style: ElementStyle | null): void {
  element.removeAttribute("data-ajet-style-kind");
  element.removeAttribute("data-ajet-style-size");
  element.removeAttribute("data-ajet-style-align");
  element.removeAttribute("data-ajet-style-bold");
  element.removeAttribute("data-ajet-style-width");
  element.removeAttribute("data-ajet-style-position");
  element.removeAttribute("data-ajet-style-display");
  for (const property of STYLE_PROPERTIES) element.style.removeProperty(property);
  if (!style) return;

  element.setAttribute("data-ajet-style-kind", style.kind);
  const moved = Boolean(style.x || style.y);
  if (moved) element.style.setProperty("--ajet-style-translate", `${style.x ?? 0}px ${style.y ?? 0}px`);
  // Most bound texts are inline spans, which ignore text-align and translate: give them a box only when a style needs one.
  if (window.getComputedStyle(element).display === "inline") {
    const aligned = style.kind === "text" && Boolean(style.align);
    if (aligned) element.setAttribute("data-ajet-style-display", "block");
    else if (moved) element.setAttribute("data-ajet-style-display", "inline-block");
  }

  if (style.kind === "text") {
    if (style.size !== undefined) {
      const base = Number.parseFloat(window.getComputedStyle(element).fontSize);
      element.style.setProperty("--ajet-style-text-size", `${base * style.size / 100}px`);
      element.setAttribute("data-ajet-style-size", "");
    }
    if (style.align) {
      element.style.setProperty("--ajet-style-text-align", style.align);
      element.setAttribute("data-ajet-style-align", "");
    }
    if (style.bold !== undefined) {
      element.style.setProperty("--ajet-style-text-weight", style.bold ? "700" : "400");
      element.setAttribute("data-ajet-style-bold", "");
    }
  } else {
    if (style.width !== undefined) {
      element.style.setProperty("--ajet-style-image-width", `${style.width}%`);
      element.setAttribute("data-ajet-style-width", "");
    }
    if (style.position) {
      element.style.setProperty("--ajet-style-image-margin-start", style.position === "left" ? "0" : "auto");
      element.style.setProperty("--ajet-style-image-margin-end", style.position === "right" ? "0" : "auto");
      element.setAttribute("data-ajet-style-position", "");
    }
  }
}

export function pageStylePath(pathname: string, locale: string): string {
  const path = pathname.replace(new RegExp(`^/${locale}(?=/|$)`), "");
  return path || "/";
}

export function styleTargetSelector(target: string): string {
  return `[data-ajet-style-target="${CSS.escape(target)}"]`;
}
