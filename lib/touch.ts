import type { FocusEvent, PointerEvent } from "react";

/** A finger, not a mouse: focusing a text box would open the keyboard over the page, so wait until the visitor taps it. Browser only. */
export const touchFirst = () => window.matchMedia("(pointer: coarse), (hover: none)").matches;

/**
 * Spread on a search box in a pop-up. On a touch screen the box keeps the cursor only after a tap on the box itself; any other focus (a
 * browser that puts the cursor in a pop-up's first text box) is dropped before the keyboard opens.
 */
export const onlyWhenTapped = {
  onPointerDown: (event: PointerEvent<HTMLInputElement>) => { event.currentTarget.dataset.tapped = "1"; },
  onClick: (event: { currentTarget: HTMLInputElement }) => { event.currentTarget.dataset.tapped = "1"; event.currentTarget.focus(); },
  onFocus: (event: FocusEvent<HTMLInputElement>) => { if (touchFirst() && !event.currentTarget.dataset.tapped) event.currentTarget.blur(); },
};
