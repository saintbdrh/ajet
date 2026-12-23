/** How much the page is scaled: 1 since 23 December 2026, when the large-screen `zoom` was removed (app/identity.css); kept so a
    future scale cannot break the drag maths. Pointer positions and
    getBoundingClientRect() are in screen pixels, so divide them by this before using them as a CSS length. Browser only. */
export const pageScale = () => parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
