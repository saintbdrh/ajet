"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import LangSwitch from "@/components/LangSwitch";
import type { SiteText } from "@/lib/cms-fields";
import { contactPhones } from "@/lib/phone";
import { workText } from "@/lib/work-text";

type HeaderText = Pick<SiteText,
  | "navEstimate" | "navFleet" | "navLounges" | "navServices" | "navQuote" | "navSafety" | "navAbout" | "footerFaqLink">;

// One-page site: the six main links scroll to their section of the home page (#home, #charter, #fleet, #lounge, #shop, #work),
// "Book Now" scrolls to the booking form. From any other page the same links go to /<locale>#<section>.
// Desktop: logo, six links, language, Book Now.
// Phones and tablets (960px and below): the Figma header, one box with the language switch and "Menu".
// Menu opens a full panel: the main four large, About and FAQ small.
const sectionIds = ["home", "charter", "fleet", "lounge", "shop", "work"];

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
  const [active, setActive] = useState("");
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

  // The section that crosses the middle of the screen is the active one (home page only).
  useEffect(() => {
    if (pathname !== `/${locale}`) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id);
    }, { rootMargin: "-45% 0px -50% 0px" });
    sectionIds.forEach((id) => { const element = document.getElementById(id); if (element) observer.observe(element); });
    return () => observer.disconnect();
  }, [pathname, locale]);

  useEffect(() => {
    const previousScroll = window.scrollY;
    if (open) window.scrollTo({ top: 0, behavior: "instant" });
    document.body.classList.toggle("nav-open", open);
    // While the full-screen menu is open, the page behind it cannot be reached with the keyboard or a
    // screen reader (it was possible to Tab through 29 hidden links). Focus starts inside the menu.
    const behind = document.querySelectorAll<HTMLElement>("#main-content, footer");
    behind.forEach((element) => element.toggleAttribute("inert", open));
    if (open) document.querySelector<HTMLElement>("#site-menu a")?.focus({ preventScroll: true });
    return () => {
      document.body.classList.remove("nav-open");
      behind.forEach((element) => element.removeAttribute("inert"));
      if (open) window.scrollTo({ top: previousScroll, behavior: "instant" });
    };
  }, [open]);

  // What charter clients look for first: where they can go, what we offer, the aircraft, and safety.
  // Airport Express, lounges, landing sites and careers are linked from the pages they belong to
  // (services, airport express, about) and from the footer, not from this menu.
  // The six sections of the one-page site, in page order.
  const primary: [string, string][] = [
    ["home", mn ? "Нүүр" : "Home"],
    ["charter", mn ? "Нислэг" : "Services"],
    ["fleet", cms.navFleet],
    ["lounge", mn ? "Лаунж" : "Lounge"],
    ["shop", mn ? "Дэлгүүр" : "Shop"],
    ["work", workText[locale].title],
  ];
  const secondary: [string, string][] = [
    [`/${locale}/safety`, cms.navSafety],
    [`/${locale}/about`, cms.navAbout],
    [`/${locale}/faq`, cms.footerFaqLink],
  ];
  const current = (href: string) => (pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined);
  // On the home page a plain anchor (native smooth scroll, working back button, hash on load); elsewhere a link to the home page section.
  const sectionLink = (id: string, label: string, className?: string, onClick?: () => void) => (isHome
    ? <a key={id} href={`#${id}`} className={className} onClick={onClick} aria-current={active === id ? "location" : undefined}>{label}</a>
    : <Link key={id} href={`/${locale}#${id}`} className={className} onClick={onClick}>{label}</Link>);
  const bookNow = mn ? "Захиалах" : "Book Now";
  // Book Now scrolls to the flight request form at the top of the home page.
  const bookHref = isHome ? "#booking" : `/${locale}#booking`;

  return (
    <header
      className={`hdr fig-hdr${isHome ? " hdr--over" : ""}${scrolled ? " is-scrolled" : ""}${open ? " is-open" : ""}`}
      onKeyDown={(event) => { if (event.key === "Escape" && open) { close(); event.currentTarget.querySelector<HTMLButtonElement>(".fig-hdr__menu")?.focus({ preventScroll: true }); } }}
    >
      <div className="fig-hdr__bar">
        {/* On the home page the logo glides back to the top (and clears any #section); elsewhere it opens the home page. */}
        <Link href={`/${locale}`} className="hdr__brand" aria-label={`${brand} — ${brandTag}`} onClick={(event) => {
          close();
          if (!isHome) return;
          event.preventDefault();
          window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
          if (window.location.hash) history.replaceState(null, "", window.location.pathname + window.location.search);
        }}>
          <img className="brand-logo" src="/img/brand/ajet-logo.svg" width="160" height="48" alt={brand} />
        </Link>

        {/* Desktop (over 960px): the earlier header with the three main links and the request button. */}
        <nav className="hdr__nav fig-hdr__desktop" aria-label={mn ? "Үндсэн цэс" : "Main navigation"}>
          {primary.map(([id, label]) => sectionLink(id, label, active === id ? "is-active" : undefined))}
        </nav>
        <div className="hdr__actions fig-hdr__desktop">
          {contactPhones(phone).slice(0, 1).map((item) => <a key={item.href} className="hdr__phone" href={item.href}>{item.label}</a>)}
          <LangSwitch locale={locale} />
          <Link href={bookHref} className="btn btn--sm hdr__cta" title={cms.navQuote}>{bookNow}</Link>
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
            {primary.map(([id, label]) => <li key={id}>{sectionLink(id, label, undefined, close)}</li>)}
          </ul>
          <ul className="fig-hdr__secondary">
            {secondary.map(([href, label]) => (
              <li key={href}><Link href={href} onClick={close} aria-current={current(href)}>{label}</Link></li>
            ))}
          </ul>
          <div className="fig-hdr__actions">
            <Link className="fig-button fig-button--light" href={bookHref} onClick={close} title={cms.navQuote}>{bookNow}</Link>
            {contactPhones(phone).map((item) => <a key={item.href} className="fig-button fig-button--outline" href={item.href}>{item.label}</a>)}
          </div>
        </div>
      </nav>
    </header>
  );
}
