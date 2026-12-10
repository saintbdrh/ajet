"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import type { Locale } from "@/lib/i18n";
import { contactPhones } from "@/lib/phone";
import { uiText } from "@/lib/ui-text";

/** A Facebook page address (Text screen, About · Facebook) as its Messenger link; anything else gives no Messenger action. */
export function messengerLink(facebook?: string) {
  try {
    const url = new URL(facebook ?? "");
    if (!/(^|\.)facebook\.com$/.test(url.hostname)) return null;
    const page = url.pathname.split("/").filter(Boolean)[0];
    return page && page !== "profile.php" ? `https://m.me/${encodeURIComponent(page)}` : null;
  } catch {
    return null;
  }
}

/**
 * [NEW ELEMENT] Floating contact button for phones (motion item 9), off unless NEXT_PUBLIC_FEATURE_PLUS_MENU=1. It opens up to three
 * actions from the site's own contact details: Call (the Text screen phone), Messenger (the Facebook page), Request a quote. An action
 * without its data is left out. Closes on a tap outside or Escape; focus goes back to the button.
 */
export default function PlusMenu({ locale, phone, facebook }: { locale: Locale; phone?: string; facebook?: string }) {
  const ui = uiText[locale];
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const call = contactPhones(phone)[0];
  const messenger = messengerLink(facebook);
  const actions: [string, string, boolean][] = [
    ...(call ? [[call.href, `${ui.call} · ${call.label}`, true] as [string, string, boolean]] : []),
    ...(messenger ? [[messenger, ui.messenger, true] as [string, string, boolean]] : []),
    [`/${locale}#booking`, ui.requestQuote, false],
  ];

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); button.current?.focus(); } };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open]);

  return (
    <div ref={root} className={`plus-menu${open ? " is-open" : ""}`}>
      <button ref={button} type="button" className="plus-menu__toggle" aria-expanded={open} aria-controls={listId}
        aria-label={open ? ui.closeContact : ui.contact} onClick={() => setOpen((value) => !value)}>
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
      </button>
      <ul id={listId} className="plus-menu__list" hidden={!open}>
        {actions.map(([href, label, external], index) => (
          <li key={href} style={{ "--i": actions.length - 1 - index } as CSSProperties}>
            {external
              ? <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel={href.startsWith("http") ? "noreferrer" : undefined} onClick={() => setOpen(false)}>{label}</a>
              : <Link href={href} onClick={() => setOpen(false)}>{label}</Link>}
          </li>
        ))}
      </ul>
    </div>
  );
}
