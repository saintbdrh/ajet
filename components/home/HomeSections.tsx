import Link from "next/link";
import type { ReactNode } from "react";
import { servicePath, type CharterService, type CharterServiceId } from "@/lib/charter-services";
import type { SiteText } from "@/lib/cms-fields";
import type { LandingSite } from "@/lib/experiences";
import { homeCopy } from "@/lib/home-copy";
import type { Locale } from "@/lib/i18n";
import { photoSrcSet, type MediaSlot } from "@/lib/media";
import { slotPhoto } from "@/lib/photos";
import ServiceShowcase from "@/components/home/ServiceShowcase";
import Rail from "@/components/home/Rail";
import { pageText } from "@/lib/text/page-text";

// The home page sections of the December 2026 design ("Home - Section 02"), below the aircraft band and the figures:
// Popular Flight Destinations (a row of photo cards that scrolls sideways), the six service tiles with an icon, and the Ulaanbaatar
// landing sites. Photographs are the A-JET livery edits.

const arrow = <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 8h10m-4-4 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>;

/** A section heading with the thin gold bar on its left ("Popular Flight Destinations", "Medical & Urgent Transport"). */
export function BarHeading({ id, children, gold = false }: { id: string; children: ReactNode; gold?: boolean }) {
  return <h2 id={id} className={`nd-bar-title${gold ? " nd-bar-title--gold" : ""}`}>{children}</h2>;
}

type Destination = { id: string; title: string; line: string; href: string; image: string; alt: string; slot: string };

/** Popular Flight Destinations: the Khagiin Khar Lake tour, then the published trip services. */
export function Destinations({ locale, cms, services, slots }: { locale: Locale; cms: SiteText; services: CharterService[]; slots: readonly MediaSlot[] }) {
  const t = homeCopy[locale];
  const trip = (id: CharterServiceId, slot: string, image?: string): Destination[] => {
    const service = services.find((item) => item.id === id);
    return service ? [{ id, title: service.title[locale], line: service.tagline[locale], href: servicePath(locale, id), image: image ?? service.image, alt: service.imageAlt[locale], slot }] : [];
  };
  const cards: Destination[] = [
    { id: "khagiin-khar", title: cms.homeLakeTitle, line: cms.homeLakeBody, href: `/${locale}/estimate#tours`, image: "/img/ajet/ec145-lake-allterrain.webp",
      alt: pageText[locale === "mn" ? "mn" : "en"].homeSections.theAJetEc145, slot: "home-dest-lake" },
    ...trip("scenic-tour", "home-dest-scenic", "/img/ajet/ec145-rooftop-clouds.webp"),
    ...trip("resort-transfers", "home-dest-resort"),
    ...trip("hunting", "home-dest-hunting", "/img/ajet/ec145-reindeer-camp.webp"),
    ...trip("special-events", "home-dest-events", "/img/ajet/ec145-forest-pad.webp"),
  ];
  return (
    <section className="nd-section nd-destinations" aria-labelledby="destinations-title">
      <Rail heading={<BarHeading id="destinations-title" gold>{t.destinationsTitle}</BarHeading>} prev={t.prev} next={t.next} label={t.destinationsTitle}>
        {cards.map((card) => { const photo = slotPhoto(slots, card.slot, card.image); return (
          <li key={card.id} className="nd-photo-card">
            <img src={photo.src} srcSet={photoSrcSet(photo.image)} style={photo.style} data-slot={photo["data-slot"]} sizes="(max-width: 640px) 84vw, 476px" alt={card.alt} loading="lazy" width="476" height="552" draggable={false} />
            <div className="nd-photo-card__body">
              <h3><Link href={card.href} className="nd-stretch">{card.title}</Link></h3>
              <p>{card.line}</p>
              <span className="nd-more" aria-hidden="true">{t.discover} {arrow}</span>
            </div>
          </li>
        ); })}
      </Rail>
    </section>
  );
}

/** Line icons for the service tiles, drawn in the gold accent (design: Services and Home). */
export const serviceIcons: Record<string, ReactNode> = {
  "airport-express": <path d="M3 19h18M4.5 13.5l3.2 1 6.8-2.2 4.4-1.4a1.6 1.6 0 0 0-1-3l-4.2 1.4-5-4.3-1.8.6 2.8 4.8-3.3 1.1-2-1.6-1.2.4z" />,
  "air-ambulance": <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M12 8v8M8 12h8" /></>,
  "photo-film": <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="m4 16 4.5-4.5 3.5 3.5 2.5-2.5L20 18" /><circle cx="15.5" cy="8.5" r="1.3" /></>,
  "scenic-tour": <path d="M4 20V9h5v11M9 20V4h7v16M16 20v-8h4v8M3 20h18M11.5 7.5h2M11.5 10.5h2M11.5 13.5h2M6 12h1M6 15h1M18 15h0" />,
  "special-events": <path d="m12 3 2.2 5 5.3.5-4 3.6 1.2 5.3L12 14.6 7.3 17.4l1.2-5.3-4-3.6 5.3-.5zM12 1v1M3 6l1 .6M21 6l-1 .6" />,
  "resort-transfers": <path d="M4 20v-6h6v6M4 14l3-3 3 3M13 20v-9a4 4 0 0 1 8 0M17 7V5M13 20h8M15 20v-4h4v4" />,
  "guest-transfers": <path d="M3 16V9a2 2 0 0 1 2-2h9l4 4h2a1 1 0 0 1 1 1v4h-2M3 16h2m4 0h6M7 18a2 2 0 1 1 0-4 2 2 0 0 1 0 4zM17 18a2 2 0 1 1 0-4 2 2 0 0 1 0 4zM5 10h8" />,
  hunting: <path d="M3 20 10 8l3 5 2-3 6 10zM15 6a2 2 0 1 0 0-.01" />,
  catering: <path d="M4 17h16M5 17a7 7 0 0 1 14 0M12 8V6M10 6h4M3 20h18" />,
  photography: <><path d="M4 8h3l2-2h6l2 2h3v11H4z" /><circle cx="12" cy="13" r="3.2" /></>,
  transfers: <path d="M3 16V9a2 2 0 0 1 2-2h9l4 4h2a1 1 0 0 1 1 1v4h-2M3 16h2m4 0h6M7 18a2 2 0 1 1 0-4 2 2 0 0 1 0 4zM17 18a2 2 0 1 1 0-4 2 2 0 0 1 0 4zM5 10h8" />,
  camper: <path d="M3 17V8h12l3 4h3v5h-2M3 17h2m4 0h6M7 19a2 2 0 1 1 0-4 2 2 0 0 1 0 4zM17 19a2 2 0 1 1 0-4 2 2 0 0 1 0 4zM6 11h5" />,
};

export function ServiceIcon({ id }: { id: string }) {
  return <svg className="nd-icon" viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{serviceIcons[id] ?? serviceIcons["airport-express"]}</svg>;
}

/** The six services of the design, as a numbered list beside a large photo (ServiceShowcase); each row opens the service's page. */
export const SIX_SERVICES: CharterServiceId[] = ["airport-express", "air-ambulance", "photo-film", "scenic-tour", "special-events", "resort-transfers"];

/** The tile's photo: the service's own photo, or for a service whose page plays a film, its first gallery photo (the film's poster is a still of the film). */
const tilePhoto = (service: CharterService) => (service.video && service.gallery?.[0]) || service.image;

export function ServiceTiles({ locale, cms, services, slots }: { locale: Locale; cms: SiteText; services: CharterService[]; slots: readonly MediaSlot[] }) {
  const t = homeCopy[locale];
  const shown = SIX_SERVICES.flatMap((id) => services.filter((service) => service.id === id));
  return (
    <section id="charter" className="nd-section onepage-section" aria-labelledby="charter-title">
      <div className="fig-wrap">
        <div className="nd-head">
          <h2 id="charter-title" className="nd-title">{cms.charterSectionTitle}</h2>
          <p className="nd-lede">{t.servicesIntro}</p>
        </div>
        <ServiceShowcase items={shown.map((service) => ({
          id: service.id, title: service.title[locale], line: service.tagline[locale], href: servicePath(locale, service.id),
          ...(({ image, style, "data-slot": slot }) => ({ photo: image, style, slot }))(slotPhoto(slots, `home-service-${service.id}`, tilePhoto(service))), alt: service.imageAlt[locale],
        }))} />
        <Link className="nd-wide-link" href={`/${locale}/services`}>{t.allServices}</Link>
      </div>
    </section>
  );
}

/** The four helipad photo slots (lib/photo-slots.ts), repeated when there are more sites. */
const padSlots = ["home-pad-1", "home-pad-2", "home-pad-3", "home-pad-4"];

/** "Where we can set you down in Ulaanbaatar": the landing sites from the admin Routes screen. Coordinates and the Directions link
 *  show only for a site whose coordinates are entered there. */
export function Helipads({ locale, cms, sites, slots }: { locale: Locale; cms: SiteText; sites: LandingSite[]; slots: readonly MediaSlot[] }) {
  const t = homeCopy[locale];
  if (sites.length === 0) return null;
  return (
    <section id="helipads" className="nd-section" aria-labelledby="helipads-title">
      <div className="fig-wrap">
        <div className="nd-head">
          <h2 id="helipads-title" className="nd-title">{cms.padsTitle}</h2>
          <p className="nd-lede">{cms.padsIntro}</p>
        </div>
        <ul className="nd-pads">
          {sites.map((site, index) => {
            const photo = slotPhoto(slots, padSlots[index % padSlots.length]);
            const located = site.latitude != null && site.longitude != null;
            return (
              <li key={site.id} className="nd-pad">
                <img src={photo.src} srcSet={photoSrcSet(photo.image)} style={photo.style} data-slot={photo["data-slot"]} sizes="(max-width: 640px) 90vw, 384px" alt="" loading="lazy" width="384" height="566" />
                <div className="nd-pad__body">
                  <h3>{site[locale]}</h3>
                  {located && (
                    <div className="nd-pad__foot">
                      <span>{site.latitude!.toFixed(6)},<br />{site.longitude!.toFixed(6)}</span>
                      <a href={`https://www.google.com/maps/dir/?api=1&destination=${site.latitude},${site.longitude}`} target="_blank" rel="noreferrer">
                        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
                        {t.directions}
                      </a>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/** The closing band of the inner pages: "Tell us where you'd like to go." and one outlined button to the request form (/quote). */
export function CtaBand({ locale, cms }: { locale: Locale; cms: SiteText }) {
  return (
    <section className="nd-cta" aria-labelledby="cta-title">
      <div className="fig-wrap">
        <h2 id="cta-title" className="nd-title">{cms.ctaTitle}</h2>
        <Link className="nd-button" href={`/${locale}/quote`}>{cms.navQuote}</Link>
      </div>
    </section>
  );
}
