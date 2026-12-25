"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { locales, type Locale } from "@/lib/i18n";
import { uiText } from "@/lib/ui-text";

const label: Record<Locale, string> = { mn: "МН", en: "EN", zh: "中文" };
const tag: Record<Locale, string> = { mn: "mn", en: "en", zh: "zh-Hans" };

/** One button with the current language; pressed, it lists МН, EN and 中文 to choose from (24 December 2026). */
export default function LangSwitch({ locale }: { locale: Locale }) {
  const path = usePathname() ?? `/${locale}`;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const outside = (event: MouseEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("mousedown", outside); document.removeEventListener("keydown", escape); };
  }, [open]);

  return (
    <span ref={box} className={`lang-switch${open ? " is-open" : ""}`}>
      <button type="button" className="lang" aria-expanded={open} aria-controls={menuId} aria-label={`${uiText[locale].language}: ${label[locale]}`} onClick={() => setOpen((value) => !value)}>
        {label[locale]}
        <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <ul id={menuId} className="lang-switch__menu" hidden={!open}>
        {locales.map((other) => {
          const href = path.replace(/^\/(mn|en|zh)(?=\/|$)/, `/${other}`);
          return (
            <li key={other}>
              <Link href={href} onClick={(event) => {
                setOpen(false);
                if (other === locale) { event.preventDefault(); return; }
                if (window.location.search || window.location.hash) {
                  event.preventDefault();
                  router.push(`${href}${window.location.search}${window.location.hash}`);
                }
              }} hrefLang={tag[other]} lang={tag[other]} aria-current={other === locale ? "true" : undefined}>
                {label[other]}
              </Link>
            </li>
          );
        })}
      </ul>
    </span>
  );
}
