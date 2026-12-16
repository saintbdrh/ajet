/** How much the page is scaled: 0.8 on large screens, else 1 (`html { zoom }` in app/identity.css). Pointer positions and
    getBoundingClientRect() are in screen pixels, so divide them by this before using them as a CSS length. Browser only. */
export const pageScale = () => parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
