// A pop-up that grows out of the card that was pressed and shrinks back into it on closing (the View Transitions API morphs the
// one into the other; app/identity.css times it). Browsers without the API, and visitors who ask for less motion, get the dialog's
// own fade. Browser only.

type ViewTransitionDocument = Document & { startViewTransition?: (update: () => void) => { finished: Promise<void> } };

const NAME = "ajet-grow";
const origins = new WeakMap<HTMLDialogElement, HTMLElement>();

function transition(update: () => void) {
  const start = (document as ViewTransitionDocument).startViewTransition;
  if (!start || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { update(); return null; }
  return start.call(document, update);
}

const name = (element: HTMLElement, value: string) => element.style.setProperty("view-transition-name", value);

/** Opens `dialog` from `from` (the card). `update` runs first, inside the transition: render the dialog's content there (flushSync). */
export function growOpen(dialog: HTMLDialogElement | null, from: Element | null | undefined, update: () => void = () => {}) {
  if (!dialog) return;
  const open = () => { update(); if (!dialog.open) dialog.showModal(); };
  if (dialog.open || !(from instanceof HTMLElement)) { open(); return; }
  origins.set(dialog, from);
  name(from, NAME);
  const running = transition(() => { name(from, ""); name(dialog, NAME); open(); });
  void running?.finished.finally(() => name(dialog, ""));
}

/** Closes `dialog` back into the card it grew from (or just closes it). */
export function growClose(dialog: HTMLDialogElement | null) {
  if (!dialog?.open) return;
  const to = origins.get(dialog);
  if (!to?.isConnected) { dialog.close(); return; }
  name(dialog, NAME);
  const running = transition(() => { name(dialog, ""); dialog.close(); name(to, NAME); });
  if (running) void running.finished.finally(() => name(to, "")); else name(to, "");
}
