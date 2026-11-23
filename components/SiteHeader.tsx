"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import LangSwitch from "@/components/LangSwitch";
import type { SiteText } from "@/lib/cms-fields";
import { contactPhones } from "@/lib/phone";

type HeaderText = Pick<SiteText,
  | "navEstimate" | "navFleet" | "navServices" | "navQuote" | "navSafety" | "navAbout" | "footerFaqLink">;

// Desktop: logo, four main links, language, request button.
// Phones and tablets (960px and below): the Figma header, one box with the language switch and "Menu".
// Menu opens a full panel: the main four large, About and FAQ small.
export default function SiteHeader({
  locale,
  brand,
  brandTag,
  cms,
  phone,
}: {
  locale: Locale;
  brand: string;
  brandTag: string;
  cms: HeaderText;
  phone?: string;
}) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const isHome = pathname === `/${locale}`;
  const mn = locale === "mn";
  const close = () => setOpen(false);

  useEffect(() => {
    close();
  }, [pathname]);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setScrolled(window.scrollY > 24));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
    };
  }, [pathname]);

  useEffect(() => {
    document.body.classList.toggle("nav-open", open);
    // While the full-screen menu is open, the page behind it cannot be reached with the keyboard or a
    // screen reader (it was possible to Tab through 29 hidden links). Focus starts inside the menu.
    const behind = document.querySelectorAll<HTMLElement>("#main-content, footer");
    behind.forEach((element) => element.toggleAttribute("inert", open));
    if (open) document.querySelector<HTMLElement>("#site-menu a")?.focus();
    return () => {
      document.body.classList.remove("nav-open");
      behind.forEach((element) => element.removeAttribute("inert"));
    };
  }, [open]);

  // What charter clients look for first: where they can go, what we offer, the aircraft, and safety.
  // Airport Express, lounges, landing sites and careers are linked from the pages they belong to
  // (services, airport express, about) and from the footer, not from this menu.
  const primary: [string, string][] = [
    [`/${locale}/estimate`, cms.navEstimate],
    [`/${locale}/services`, cms.navServices],
    [`/${locale}/fleet`, cms.navFleet],
    [`/${locale}/safety`, cms.navSafety],
  ];
  const secondary: [string, string][] = [
    [`/${locale}/about`, cms.navAbout],
    [`/${locale}/faq`, cms.footerFaqLink],
  ];
  const current = (href: string) => (pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined);

  return (
    <header
      className={`hdr fig-hdr${isHome ? " hdr--over" : ""}${scrolled ? " is-scrolled" : ""}${open ? " is-open" : ""}`}
      onKeyDown={(event) => { if (event.key === "Escape" && open) { close(); event.currentTarget.querySelector<HTMLButtonElement>(".fig-hdr__menu")?.focus(); } }}
    >
      <div className="fig-hdr__bar">
        <Link href={`/${locale}`} className="hdr__brand" onClick={close} aria-label={`${brand} — ${brandTag}`}>
          <img className="brand-logo" src="/img/brand/ajet-logo.svg" width="160" height="48" alt={brand} />
        </Link>

        {/* Desktop (over 960px): the earlier header with the three main links and the request button. */}
        <nav className="hdr__nav fig-hdr__desktop" aria-label={mn ? "Үндсэн цэс" : "Main navigation"}>
          {primary.map(([href, label]) => (
            <Link key={href} href={href} aria-current={current(href)} className={current(href) ? "is-active" : undefined}>{label}</Link>
          ))}
        </nav>
        <div className="hdr__actions fig-hdr__desktop">
          {contactPhones(phone).map((item) => <a key={item.href} className="hdr__phone" href={item.href}>{item.label}</a>)}
          <LangSwitch locale={locale} />
          <Link href={`/${locale}/quote`} className="btn btn--sm hdr__cta">{cms.navQuote}</Link>
        </div>

        {/* Phones and tablets: the designer's box with the language switch and "Menu". */}
        <div className="fig-hdr__box">
          <LangSwitch locale={locale} />
          <button
            className="fig-hdr__menu"
            type="button"
            aria-expanded={open}
            aria-controls="site-menu"
            // The visible word is hidden on narrow phones (identity.css), so the name is stated here.
            aria-label={open ? (mn ? "Хаах" : "Close") : (mn ? "Цэс" : "Menu")}
            onClick={() => setOpen((value) => !value)}
          >
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              {open
                ? <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                : <path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />}
            </svg>
            <span>{open ? (mn ? "Хаах" : "Close") : (mn ? "Цэс" : "Menu")}</span>
          </button>
        </div>
      </div>

      <nav id="site-menu" className="fig-hdr__panel" aria-label={mn ? "Үндсэн цэс" : "Main navigation"} hidden={!open}>
        <div className="fig-wrap fig-hdr__panel-inner">
          <ul className="fig-hdr__primary">
            {primary.map(([href, label]) => (
              <li key={href}><Link href={href} onClick={close} aria-current={current(href)}>{label}</Link></li>
            ))}
          </ul>
          <ul className="fig-hdr__secondary">
            {secondary.map(([href, label]) => (
              <li key={href}><Link href={href} onClick={close} aria-current={current(href)}>{label}</Link></li>
            ))}
          </ul>
          <div className="fig-hdr__actions">
            <Link className="fig-button fig-button--light" href={`/${locale}/quote`} onClick={close}>{cms.navQuote}</Link>
            {contactPhones(phone).map((item) => <a key={item.href} className="fig-button fig-button--outline" href={item.href}>{item.label}</a>)}
          </div>
        </div>
      </nav>
    </header>
  );
}
