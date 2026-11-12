"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import LangSwitch from "@/components/LangSwitch";
import type { SiteText } from "@/lib/cms-fields";

type HeaderText = Pick<SiteText,
  | "navEstimate" | "navFleet" | "navServices" | "navQuote" | "navAirportExpress" | "navLounges"
  | "navCareers" | "navSafety" | "navAbout" | "navHelipads" | "footerFaqLink">;

// Desktop: the earlier header (logo, three main links, language, request button).
// Phones and tablets (960px and below): the Figma header, one box with the language switch and "Menu".
// Menu opens a full panel with every page; the main three are large, the rest small.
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
    return () => document.body.classList.remove("nav-open");
  }, [open]);

  const primary: [string, string][] = [
    [`/${locale}/estimate`, cms.navEstimate],
    [`/${locale}/fleet`, cms.navFleet],
    [`/${locale}/services`, cms.navServices],
  ];
  const secondary: [string, string][] = [
    [`/${locale}/airport-express`, cms.navAirportExpress],
    [`/${locale}/lounges`, cms.navLounges],
    [`/${locale}/safety`, cms.navSafety],
    [`/${locale}/about`, cms.navAbout],
    [`/${locale}/helipads`, cms.navHelipads],
    [`/${locale}/careers`, cms.navCareers],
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
          {phone && <a className="hdr__phone" href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</a>}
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
            {phone && <a className="fig-button fig-button--outline" href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</a>}
          </div>
        </div>
      </nav>
    </header>
  );
}
