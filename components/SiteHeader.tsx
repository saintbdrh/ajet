"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from "react";
import type { Locale } from "@/lib/i18n";
import LangSwitch from "@/components/LangSwitch";
import RollLabel from "@/components/RollLabel";
import type { SiteText } from "@/lib/cms-fields";
import { features } from "@/lib/motion";
import { contactPhones } from "@/lib/phone";
import { uiText } from "@/lib/ui-text";
import { pageText } from "@/lib/text/page-text";

/** Past this many pixels the header takes its solid surface and may hide while scrolling down (motion item 10). */
const SOLID_AFTER = 80;
/** A menu row's place in the entrance stagger (identity.css, "Motion" 13). */
const row = (index: number) => ({ "--i": index }) as CSSProperties;

type HeaderText = Pick<SiteText,
  | "navEstimate" | "navFleet" | "navLounges" | "navServices" | "navQuote" | "navSafety" | "navAbout" | "footerFaqLink">;

// Main links (design of December 2026): Home, Services (home section), Plan Your Journey (the journey planner), Blog (home section), About Us
// (a drop-down: Company Profile, Fleet, Safety Certificates, Lounge, Work With Us, Social Media) and Contact (the footer's contact
// column, #contact, on every page). Desktop: logo, those links and the language switch; the phone number and Book Now left the desktop
// bar with that design (the hero has the booking bar and "Call for Inquiries").
// Phones and small tablets (below 800px): the Figma header, one box with the language switch and "Menu"; the panel lists the main
// links large and the About Us links under their heading.
const sectionIds = ["home", "charter", "home-blog"];

export default function SiteHeader({
  locale,
  brand,
  brandTag,
  cms,
  phone,
  hasBlog = true,
}: {
  locale: Locale;
  brand: string;
  brandTag: string;
  cms: HeaderText;
  phone?: string;
  /** False while no blog post is published: the Blog link is left out (the home page has no Blog section then). */
  hasBlog?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [active, setActive] = useState("");
  const [aboutOpen, setAboutOpen] = useState(false);
  const current = (href: string) => (pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined);
  const pathname = usePathname();
  const isHome = pathname === `/${locale}`;
  const isServicesRoute = pathname === `/${locale}/services` || pathname.startsWith(`/${locale}/services/`);
  const mn = locale === "mn";
  const ui = uiText[locale];
  const close = () => setOpen(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  // The control that opened the menu (the header toggle, or the bottom pill when that is switched on) gets focus back on Escape.
  const opener = useRef<HTMLElement | null>(null);
  const openRef = useRef(open);
  useEffect(() => { openRef.current = open; }, [open]);
  // Closing the menu puts the page back where it was; that jump must not count as scrolling down (it would hide the header).
  const ignoreScroll = useRef(false);
  // Where a link in the open menu leads: a section id on this page, or true for another page. Closing with ✕ or Escape leaves it null
  // and the page returns to where it was; a followed link must not be pulled back there (phones showed the top instead of the section).
  const following = useRef<string | true | null>(null);
  const follow = (target: string | true) => { following.current = target; close(); };

  // A new page closes the menu and the About Us drop-down.
  const [shownPath, setShownPath] = useState(pathname);
  if (pathname !== shownPath) {
    setShownPath(pathname);
    close();
    setAboutOpen(false);
  }

  // The About Us drop-down closes on a click elsewhere or Escape.
  useEffect(() => {
    if (!aboutOpen) return;
    const outside = (event: MouseEvent) => { if (!(event.target as Element | null)?.closest?.(".hdr-about")) setAboutOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setAboutOpen(false); };
    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("mousedown", outside); document.removeEventListener("keydown", escape); };
  }, [aboutOpen]);

  // Past 80px the header is solid (its surface and hairline); scrolling down hides it, scrolling up brings it back. Never while the
  // menu is open or a field in the header has focus. One read per frame, passive listener; the hide is a transform (no layout shift).
  useEffect(() => {
    let frame = 0;
    let last = window.scrollY;
    const typing = () => {
      const focused = document.activeElement;
      return !!focused && !!header.current?.contains(focused) && focused.matches("input, textarea, select");
    };
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = Math.max(0, window.scrollY);
        setScrolled(y > SOLID_AFTER);
        if (ignoreScroll.current) { ignoreScroll.current = false; last = y; return; }
        if (y <= SOLID_AFTER || openRef.current) { setHidden(false); last = y; return; }
        if (Math.abs(y - last) < 6) return;
        setHidden(y > last && !typing());
        last = y;
      });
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
      if (!open) return;
      const target = following.current;
      following.current = null;
      if (target === null) { ignoreScroll.current = true; window.scrollTo({ top: previousScroll, behavior: "instant" }); }
      else if (target !== true) document.getElementById(target)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    };
  }, [open]);

  // The main sections of the one-page site, in page order. Merch sits inside the A-Jet Lounge section.
  const primary: [string, string][] = [["home", pageText[mn ? "mn" : "en"].header.home]];
  // Pages of their own, after the home-section links: Plan Your Journey.
  const pages: [string, string][] = [
    [`/${locale}/estimate`, cms.navEstimate],
  ];
  const contactLabel = pageText[mn ? "mn" : "en"].header.contact;
  // About Us (client brief 9.1): company profile, work with us, safety certificates, social media and the fleet.
  const aboutLabel = cms.navAbout;
  const about: [string, string][] = [
    [`/${locale}/about`, pageText[mn ? "mn" : "en"].header.companyProfile],
    [`/${locale}/fleet`, cms.navFleet],
    [`/${locale}/safety`, pageText[mn ? "mn" : "en"].header.safetyCertificates],
    [`/${locale}/lounge`, pageText[mn ? "mn" : "en"].header.lounge],
    [`/${locale}/work`, pageText[mn ? "mn" : "en"].header.workWithUs],
    [`/${locale}/about#social`, pageText[mn ? "mn" : "en"].header.socialMedia],
  ];
  // `then`: where a click from the open menu leads (see follow); absent in the bar.
  const pageLink = ([href, label]: [string, string], className?: (on: boolean) => string | undefined, then?: string | true) =>
    <Link key={href} href={href} className={className?.(!!current(href))} onClick={then === undefined ? undefined : () => follow(then)} aria-current={current(href)}>{label}</Link>;
  const secondary: [string, string][] = [
    [`/${locale}/faq`, cms.footerFaqLink],
  ];
  const aboutActive = about.some(([href]) => !href.includes("#") && current(href));

  // On the home page a plain anchor (native smooth scroll, working back button, hash on load); elsewhere a link to the home page section.
  const sectionLink = (id: string, label: string, className?: string, then?: string | true) => (isHome
    ? <a key={id} href={`#${id}`} className={className} onClick={then === undefined ? undefined : () => follow(then)} aria-current={active === id ? "location" : undefined}>{label}</a>
    : <Link key={id} href={`/${locale}#${id}`} className={className} onClick={then === undefined ? undefined : () => follow(then)}>{label}</Link>);
  const bookNow = pageText[mn ? "mn" : "en"].header.bookNow;
  const blogLabel = pageText[mn ? "mn" : "en"].header.blog;
  const menuIndex = primary.length + pages.length + 1 + (hasBlog ? 1 : 0);
  // Book Now scrolls to the flight request form at the top of the home page.
  const bookHref = isHome ? "#booking" : `/${locale}#booking`;

  // While the menu is open, Tab and Shift+Tab stay inside the header (bar and panel); Escape closes it and returns focus.
  const onHeaderKey = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (!open) return;
    if (event.key === "Escape") {
      close();
      (opener.current ?? toggle.current)?.focus({ preventScroll: true });
      return;
    }
    if (event.key !== "Tab") return;
    const items = [...event.currentTarget.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")].filter((item) => item.getClientRects().length > 0);
    if (!items.length) return;
    const first = items[0]; const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };
  const openMenu = (from: HTMLElement) => { opener.current = from; setOpen((value) => !value); };

  return (
    <>
    <header
      ref={header}
      className={`hdr fig-hdr${isHome ? " hdr--over" : ""}${scrolled ? " is-scrolled" : ""}${open ? " is-open" : ""}${hidden && !open ? " is-hidden" : ""}`}
      onKeyDown={onHeaderKey}
      // A hidden header comes back as soon as anything in it gets keyboard focus.
      onFocus={() => setHidden(false)}
    >
      <div className="fig-hdr__bar">
        {/* On the home page the logo glides back to the top (and clears any #section); elsewhere it opens the home page. */}
        <Link href={`/${locale}`} className="hdr__brand" aria-label={`${brand} — ${brandTag}`} onClick={(event) => {
          if (open) follow(true);
          if (!isHome) return;
          event.preventDefault();
          window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
          if (window.location.hash) history.replaceState(null, "", window.location.pathname + window.location.search);
        }}>
          <img className="brand-logo" src="/img/brand/ajet-logo.svg" width="160" height="48" alt={brand} />
        </Link>

        {/* Desktop and larger tablets (800px and wider): the earlier header with the three main links and the request button. */}
        {/* No underline: the current page's link is in full white, the others dimmed until hovered (identity.css, "Motion" 11). */}
        <nav className="hdr__nav fig-hdr__desktop" aria-label={pageText[mn ? "mn" : "en"].header.mainNavigation}>
          {primary.map(([id, label]) => sectionLink(id, label, isHome && (active === id || active === "") ? "is-active" : undefined))}
          {sectionLink("charter", cms.navServices, (isHome && active === "charter") || isServicesRoute ? "is-active" : undefined)}
          {pages.map((page) => pageLink(page, (on) => (on ? "is-active" : undefined)))}
          {hasBlog && sectionLink("home-blog", blogLabel, isHome && active === "home-blog" ? "is-active" : undefined)}
          <div className={`hdr-about${aboutOpen ? " is-open" : ""}`}>
            <button type="button" className={aboutActive ? "is-active" : undefined} aria-expanded={aboutOpen} aria-controls="hdr-about-menu" onClick={() => setAboutOpen((value) => !value)}>
              {aboutLabel}
              <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <ul id="hdr-about-menu" className="hdr-about__menu" hidden={!aboutOpen}>
              {about.map(([href, label]) => <li key={href}><Link href={href} aria-current={href.includes("#") ? undefined : current(href)} onClick={() => setAboutOpen(false)}>{label}</Link></li>)}
            </ul>
          </div>
          <a href="#contact">{contactLabel}</a>
        </nav>
        <div className="hdr__actions fig-hdr__desktop">
          <LangSwitch locale={locale} />
        </div>

        {/* Phones and tablets: the designer's box with the language switch and "Menu". */}
        <div className="fig-hdr__box">
          <LangSwitch locale={locale} />
          <button
            ref={toggle}
            className="fig-hdr__menu"
            type="button"
            aria-expanded={open}
            aria-controls="site-menu"
            // The visible word is hidden on narrow phones (identity.css), so the name is stated here.
            aria-label={open ? ui.closeMenu : ui.openMenu}
            onClick={(event) => openMenu(event.currentTarget)}
          >
            {/* The three lines; open, the top and bottom ones turn into an ✕ (identity.css, "Motion" 12). */}
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              <path className="bar-all" d="M4 7h16M4 12h16M4 17h16" />
              <path className="bar-top" d="M4 7h16" />
              <path className="bar-bottom" d="M4 17h16" />
            </svg>
            <span>{open ? (pageText[mn ? "mn" : "en"].header.close) : (pageText[mn ? "mn" : "en"].header.menu)}</span>
          </button>
        </div>
      </div>

      <nav id="site-menu" className="fig-hdr__panel" aria-label={pageText[mn ? "mn" : "en"].header.mainNavigation} hidden={!open}>
        <div className="fig-wrap fig-hdr__panel-inner">
          <ul className="fig-hdr__primary">
            {primary.map(([id, label], index) => <li key={id} style={row(index)}>{sectionLink(id, label, undefined, isHome ? id : true)}</li>)}
            <li style={row(1)}>{sectionLink("charter", cms.navServices, undefined, isHome ? "charter" : true)}</li>
            {pages.map((page, index) => <li key={page[0]} style={row(2 + index)}>{pageLink(page, undefined, true)}</li>)}
            {hasBlog && <li style={row(2 + pages.length)}>{sectionLink("home-blog", blogLabel, undefined, isHome ? "home-blog" : true)}</li>}
            <li style={row(menuIndex)}><a href="#contact" onClick={() => follow("contact")}>{contactLabel}</a></li>
          </ul>
          <p className="fig-hdr__group" style={row(menuIndex + 1)}>{aboutLabel}</p>
          <ul className="fig-hdr__secondary fig-hdr__about" style={row(menuIndex + 2)}>
            {about.map(([href, label]) => (
              <li key={href}><Link href={href} onClick={() => follow(true)} aria-current={href.includes("#") ? undefined : current(href)}>{label}</Link></li>
            ))}
          </ul>
          <ul className="fig-hdr__secondary" style={row(menuIndex + 3)}>
            {secondary.map(([href, label]) => (
              <li key={href}><Link href={href} onClick={() => follow(true)} aria-current={current(href)}>{label}</Link></li>
            ))}
          </ul>
          <div className="fig-hdr__actions" style={row(menuIndex + 4)}>
            <Link className="fig-button fig-button--light" href={bookHref} onClick={() => follow(isHome ? "booking" : true)} title={cms.navQuote}><RollLabel>{bookNow}</RollLabel></Link>
            {contactPhones(phone).map((item) => <a key={item.href} className="fig-button fig-button--outline" href={item.href}>{item.label}</a>)}
          </div>
        </div>
      </nav>
    </header>

    {/* [NEW ELEMENT] Floating pill (phones, motion item 17): "Menu · Request a quote". Off unless NEXT_PUBLIC_FEATURE_PILL_NAV=1;
        the header's own menu stays the default. "Menu" opens the same full menu as the header button. */}
    {features.pillNav && (
      <div className={`pill-nav${open ? " is-away" : ""}`}>
        <button type="button" aria-expanded={open} aria-controls="site-menu" onClick={(event) => openMenu(event.currentTarget)}>{ui.menu}</button>
        <span aria-hidden="true">·</span>
        <Link href={bookHref} title={cms.navQuote}>{ui.requestQuote}</Link>
      </div>
    )}
    </>
  );
}
