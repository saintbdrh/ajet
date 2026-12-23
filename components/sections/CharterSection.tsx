import Link from "next/link";
import MediaView from "@/components/MediaView";
import { charterGroups, servicePath, type CharterService } from "@/lib/charter-services";
import type { Locale } from "@/lib/i18n";
import { mediaUrl, photoSrcSet } from "@/lib/media";
import { loc } from "@/lib/zh";

/**
 * One service tile, the same everywhere (home page, "Other services" on each service page): the photo, the name, a short tagline
 * and an arrow. The name and tagline each keep two lines of room, so names and taglines line up across a row. The whole tile is one link to the service's page (/services/<id>), where the visitor books; the
 * name's link stretches over the tile. The medical film plays only while its tile is hovered.
 */
export function CharterTile({ service, locale, sizes, heading: Heading = "h3" }: {
  service: CharterService; locale: Locale; sizes: string; heading?: "h3" | "h4";
}) {
  return (
    <article className="charter-tile" id={service.id} data-group={service.group} aria-labelledby={`${service.id}-title`}>
      <MediaView className="charter-tile__image" src={mediaUrl(service.video ?? service.image)} video={!!service.video} poster={service.video ? mediaUrl(service.image) : undefined}
        hoverPlay={service.video ? ".charter-tile" : undefined} srcSet={service.video ? undefined : photoSrcSet(service.image)} sizes={sizes}
        alt={loc(service.imageAlt, locale)} style={service.imagePosition ? { objectPosition: service.imagePosition } : undefined} />
      <span className="charter-tile__arrow" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="18" height="18"><path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
      <div className="charter-tile__body">
        <Heading id={`${service.id}-title`}><Link className="charter-tile__link" href={servicePath(locale, service.id)}>{loc(service.title, locale)}</Link></Heading>
        <p className="charter-tile__tagline">{loc(service.tagline, locale)}</p>
      </div>
    </article>
  );
}

// Section "Services" of the home page: the title, then the shown services in one even grid (four across on desktop, two
// on tablets, a swipeable row on phones), grouped as in charterGroups and in the order set on the admin Services screen.
// Each tile keeps its anchor (#airport-express, ...).
export default function CharterSection({ locale, services: shown, title }: { locale: Locale; services: CharterService[]; title: string }) {
  const services = charterGroups.flatMap((group) => shown.filter((service) => service.group === group.id));

  return (
    <section id="charter" className="fig-section onepage-section" aria-labelledby="charter-title">
      <div className="fig-wrap">
        <div className="section-head">
          <h2 id="charter-title" className="fig-title">{title}</h2>
        </div>
        <div className="charter-grid3 charter-grid3--all">
          {services.map((service) => (
            <CharterTile key={service.id} service={service} locale={locale} sizes="(max-width: 640px) 84vw, (max-width: 1024px) 46vw, 24vw" />
          ))}
        </div>
      </div>
    </section>
  );
}
