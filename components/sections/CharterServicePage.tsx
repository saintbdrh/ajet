import Link from "next/link";
import MediaView from "@/components/MediaView";
import { PartnerBadge, ServiceRequestButton } from "@/components/booking/RequestForm";
import { CharterTile } from "@/components/sections/CharterSection";
import type { CharterGroupId, CharterService } from "@/lib/charter-services";
import type { SiteText } from "@/lib/cms-fields";
import type { Locale } from "@/lib/i18n";
import { mediaUrl, photoSrcSet } from "@/lib/media";
import RollLabel from "@/components/RollLabel";
import { loc } from "@/lib/zh";

/**
 * The page of one service (/services/<id>), the same layout for all eight: a full-width photo (the medical film for Medical
 * Transport) with the name, tagline and "Book now"; the wording and lists beside a navy card with the facts, partner and terms;
 * the service's photos; then three other services as tiles. The service comes from the admin Services screen (built-in wording in
 * lib/charter-services.ts), the page's own words from the Text screen. "Book now" opens the request pop-up with this service chosen.
 */
export default function CharterServicePage({ locale, service, services, cms }: { locale: Locale; service: CharterService; services: CharterService[]; cms: SiteText }) {
  const t = { back: cms.charterSectionTitle, book: cms.servicePageBook, facts: cms.servicePageFacts, photos: cms.servicePagePhotos, more: cms.servicePageMore };
  const details = service.details;
  const groupNames: Record<CharterGroupId, string> = { private: cms.charterGroupPrivate, business: cms.charterGroupBusiness, specialized: cms.charterGroupSpecialized };
  const group = groupNames[service.group];
  const paragraphs = details?.paragraphs?.length ? details.paragraphs.map((item) => loc(item, locale)) : [loc(service.body, locale)];
  const partners = service.providers ?? [...new Set([...(service.logos ?? []), ...(service.partner ? [service.partner] : [])])];
  const gallery = service.gallery ?? [];
  // Other services: the rest of this group first, then the others in page order, three in all.
  const others = [
    ...services.filter((item) => item.group === service.group && item.id !== service.id),
    ...services.filter((item) => item.group !== service.group),
  ].slice(0, 3);

  return (
    <>
      <header className="svc-hero">
        <MediaView className="svc-hero__media" src={mediaUrl(service.video ?? service.image)} video={!!service.video} poster={service.video ? mediaUrl(service.image) : undefined}
          srcSet={service.video ? undefined : photoSrcSet(service.image)} sizes="100vw" loading="eager" fetchPriority="high"
          alt={loc(service.imageAlt, locale)} style={service.imagePosition ? { objectPosition: service.imagePosition } : undefined} />
        <div className="fig-wrap svc-hero__copy">
          <Link className="svc-back" href={`/${locale}#charter`}><span aria-hidden="true">←</span> {t.back}</Link>
          {group && <p className="svc-kicker">{group}</p>}
          <h1>{loc(details?.heading, locale) ?? loc(service.title, locale)}</h1>
          <p className="svc-hero__tagline">{loc(service.tagline, locale)}</p>
          <ServiceRequestButton serviceId={service.id} className="fig-button fig-button--light"><RollLabel>{t.book}</RollLabel></ServiceRequestButton>
        </div>
      </header>

      <section className="fig-section svc-body" aria-label={loc(service.title, locale)}>
        <div className="fig-wrap svc-layout">
          <div className="svc-copy">
            {paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            {service.groups?.map((list) => (
              <div className="svc-list" key={list.label.en}>
                <h2>{loc(list.label, locale)}</h2>
                <ul>{list.items.map((item) => <li key={item.en}>{loc(item, locale)}</li>)}</ul>
              </div>
            ))}
            {details?.list?.length ? (
              <div className="svc-list">
                {details.listTitle && <h2>{loc(details.listTitle, locale)}</h2>}
                <ul>{details.list.map((item) => <li key={item.en}>{loc(item, locale)}</li>)}</ul>
              </div>
            ) : null}
          </div>

          {/* The Figma navy card: facts, partner, what is not promised, and the button again. */}
          <aside className="svc-card" aria-label={t.facts}>
            <p className="svc-card__title">{t.facts}</p>
            {service.facts.length > 0 && (
              <dl className="svc-facts">
                {service.facts.map((fact) => <div key={fact.label.en}><dt>{loc(fact.label, locale)}</dt><dd>{loc(fact.value, locale)}</dd></div>)}
              </dl>
            )}
            {partners.length > 0 && <PartnerBadge locale={locale} id={partners} />}
            {service.partner && details?.partnerAbout && <p className="svc-card__partner">{loc(details.partnerAbout, locale)}</p>}
            <p className="svc-card__note">{loc(service.note, locale)}</p>
            <ServiceRequestButton serviceId={service.id} className="fig-button fig-button--light svc-card__cta"><RollLabel>{t.book}</RollLabel></ServiceRequestButton>
          </aside>
        </div>
      </section>

      {gallery.length > 0 && (
        <section className="fig-section svc-gallery" aria-labelledby="svc-photos-title">
          <div className="fig-wrap">
            <h2 id="svc-photos-title" className="fig-title">{t.photos}</h2>
            <div className="svc-gallery__grid" data-count={gallery.length}>
              {gallery.map((src) => (
                <img key={src} src={mediaUrl(src)} srcSet={photoSrcSet(src)} sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 600px"
                  alt="" width="1600" height="1066" loading="lazy" decoding="async" />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="fig-section svc-more" aria-labelledby="svc-more-title">
        <div className="fig-wrap">
          <h2 id="svc-more-title" className="fig-title">{t.more}</h2>
          <div className="charter-grid3" data-columns="3">
            {others.map((item) => <CharterTile key={item.id} service={item} locale={locale} heading="h3" sizes="(max-width: 640px) 84vw, (max-width: 1024px) 46vw, 32vw" />)}
          </div>
        </div>
      </section>

    </>
  );
}
