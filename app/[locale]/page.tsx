import { withSeo } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import AircraftSlider, { type SlideAircraft } from "@/components/home/AircraftSlider";
import QuoteBar from "@/components/home/QuoteBar";
import ServiceIcon from "@/components/home/ServiceIcon";
import { serviceCards } from "@/lib/service-text";
import { getDestinations, getFleet, getSiteText, mediaUrl } from "@/lib/content";
import { getDatabase } from "@/lib/db";
import { getPublicStats } from "@/lib/flight-stats";
import { isLocale, t } from "@/lib/i18n";
import { plannerPlaces } from "@/lib/planner";
import { lakeTourPriceLabel } from "@/lib/lake-tour";

// Home page, built from the Figma design "Desktop - 10" (November 2026).
// Layout and type follow the design; content and links are the site's own features.

const isRealPhone = (value: string) => !!value.trim() && !value.includes("[") && value.trim() !== "+976 7000 0000";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const db = await getDatabase();
  const [cms, fleet, destinations, stats] = await Promise.all([
    getSiteText(locale),
    getFleet(),
    getDestinations(),
    db ? getPublicStats(db).catch((error) => { console.error("[home] Flight statistics unavailable", error); return null; }) : Promise.resolve(null),
  ]);
  const h = t(locale).home;
  const mn = locale === "mn";

  const realAircraft = fleet.filter((item) => !item.placeholder);
  const slides: SlideAircraft[] = realAircraft.length
    ? realAircraft.map((item) => ({ id: item.id, name: item.name, desc: item.desc?.[locale] ?? "" }))
    : [{ id: "ec145", name: "Airbus EC145", desc: mn
      ? "EC145 нисдэг тэрэгний тохиргоо болон боломжийг хүсэлт бүрээр баталгаажуулна."
      : "The EC145 cabin and aircraft availability are confirmed for every request." }];
  const barAircraft = realAircraft.find((item) => item.seats) ?? null;
  const places = plannerPlaces(locale, destinations);
  const phone = isRealPhone(cms.contactPhone) ? cms.contactPhone.trim() : null;

  const ways = [
    ...serviceCards(locale, cms).map((service) => ({ id: service.id, title: service.name, body: service.body, href: `/${locale}/services/${service.id}` })),
    { id: "transfers", title: cms.transfersName, body: cms.homeWaysTransfersBody, href: `/${locale}/services/transfers` },
    { id: "express", title: cms.navAirportExpress, body: cms.homeWaysExpressBody, href: `/${locale}/airport-express` },
    { id: "lake", title: cms.lakeTitle, body: cms.homeWaysLakeBody, href: `/${locale}/estimate#khagiin-khar`, price: lakeTourPriceLabel(locale) },
  ];
  const why = [
    { title: cms.homeWhy1Title, body: cms.homeWhy1Text, position: "92% 50%" },
    { title: cms.homeWhy2Title, body: cms.homeWhy2Text, position: "50% 50%" },
    { title: cms.homeWhy3Title, body: cms.homeWhy3Text, position: "8% 50%" },
  ];
  const journeys = [
    { title: cms.homeJourney1Title, body: cms.homeJourney1Text, href: `/${locale}/airport-express`, image: "/img/design/vehicle.webp" },
    { title: cms.homeJourney2Title, body: cms.homeJourney2Text, href: `/${locale}/services/photography`, image: "/img/design/cockpit-window.webp" },
    { title: cms.homeJourney3Title, body: cms.homeJourney3Text, href: `/${locale}/estimate#khagiin-khar`, image: "/img/places/terelj-rocks.webp", price: lakeTourPriceLabel(locale) },
  ];
  const sites = destinations.slice(0, 3);
  const showStats = !!stats && stats.total_flights > 0;
  const number = (value: number) => new Intl.NumberFormat(mn ? "mn-MN" : "en-US", { maximumFractionDigits: 0 }).format(value);

  return (
    <div className="fig-home">
      {/* Hero */}
      <section className="fig-hero" aria-labelledby="hero-title">
        <img className="fig-hero__photo" src="/img/design/hero-city.webp" alt="" width="2400" height="1614" fetchPriority="high" />
        <div className="fig-wrap fig-hero__copy">
          <h1 id="hero-title">{cms.homeTitle}</h1>
          <p className="fig-hero__intro">{cms.homeIntro}</p>
          <div className="fig-hero__actions">
            <Link className="fig-button fig-button--navy" href={`/${locale}/quote`}>{cms.heroCta}</Link>
            {phone && <a className="fig-button fig-button--outline" href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</a>}
          </div>
          <QuoteBar locale={locale} places={places} aircraft={barAircraft ? { name: barAircraft.name, seats: barAircraft.seats! } : null} text={h.bar} />
        </div>
      </section>

      {/* Aircraft */}
      <AircraftSlider aircraft={slides} bookLabel={cms.homeAircraftBook} quoteHref={`/${locale}/quote`} prevLabel={h.aircraftPrev} nextLabel={h.aircraftNext} />

      <div className="fig-band">
        {/* Why choose us */}
        <section className="fig-section" aria-labelledby="why-title">
          <div className="fig-wrap">
            <h2 id="why-title" className="fig-title">{cms.homeWhyTitle}</h2>
            <div className="fig-grid fig-grid--3">
              {why.map((item) => (
                <article className="fig-photo-card fig-photo-card--why" key={item.title}>
                  <img src="/img/design/aircraft-mountains.webp" alt="" width="1200" height="646" loading="lazy" style={{ objectPosition: item.position }} />
                  <div><h3>{item.title}</h3><p>{item.body}</p></div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* More than the flight */}
        <section className="fig-section fig-split" aria-labelledby="more-title">
          <div className="fig-wrap fig-split__inner">
            <div className="fig-split__copy">
              <h2 id="more-title" className="fig-title">{cms.homeEditorialTitle}</h2>
              <p className="fig-lede">{cms.homeEditorialBody}</p>
              <Link className="fig-button fig-button--dark" href={`/${locale}/services`}>{cms.homeEditorialButton}</Link>
            </div>
            <img className="fig-split__image" src="/img/design/cabin-seats.webp" alt={mn ? "A-JET нисдэг тэрэгний бүхээгийн суудал" : "A-JET cabin seating"} width="1400" height="1008" loading="lazy" />
          </div>
        </section>

        {/* Next journey */}
        <section className="fig-section" aria-labelledby="journeys-title">
          <div className="fig-wrap">
            <div className="fig-heading-row">
              <h2 id="journeys-title" className="fig-title">{cms.homeJourneysTitle}</h2>
              <span className="fig-heading-rule" aria-hidden="true"><img src="/img/brand/ajet-symbol.svg" alt="" width="34" height="24" /></span>
            </div>
            <div className="fig-grid fig-grid--3">
              {journeys.map((item) => (
                <Link className="fig-photo-card fig-photo-card--journey" href={item.href} key={item.title}>
                  <img src={item.image} alt="" width="1400" height="800" loading="lazy" />
                  <div>{"price" in item && item.price && <span className="fig-price">{item.price}</span>}<h3>{item.title}</h3><p>{item.body}</p><span className="fig-more">{cms.homeJourneyLink} <span aria-hidden="true">→</span></span></div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Six ways */}
        <section className="fig-section" aria-labelledby="ways-title">
          <div className="fig-wrap">
            <h2 id="ways-title" className="fig-title">{cms.homeWaysTitle}</h2>
            <p className="fig-lede fig-lede--wide">{cms.homeWaysIntro}</p>
            <div className="fig-grid fig-grid--3">
              {ways.map((item) => (
                <Link className="fig-card" href={item.href} key={item.id}>
                  <ServiceIcon id={item.id} />
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                  {"price" in item && item.price && <span className="fig-price">{item.price}</span>}
                </Link>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Plan anywhere: the design's large photo band, with real flight statistics when there are any */}
      <section className="fig-feature" aria-labelledby="plan-title">
        <img className="fig-feature__photo" src="/img/design/aerial-sea.webp" alt="" width="2400" height="2347" loading="lazy" />
        <div className="fig-wrap fig-feature__copy">
          <h2 id="plan-title" className="fig-title">{cms.destTitle}</h2>
          <p className="fig-lede">{cms.destIntro}</p>
          <Link className="fig-pin-link" href={`/${locale}/estimate`}>
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
            {cms.navEstimate}
          </Link>
          {showStats && (
            <dl className="fig-stats">
              <div><dd>{number(stats!.total_km)}</dd><dt>{h.statsKm}</dt></div>
              <div><dd>{number(stats!.total_flights)}</dd><dt>{h.statsFlights}</dt></div>
            </dl>
          )}
        </div>
      </section>

      {/* Where we can set you down */}
      <section className="fig-section fig-sites" aria-labelledby="sites-title">
        <div className="fig-wrap">
          <h2 id="sites-title" className="fig-title fig-title--gold">{cms.homeSitesTitle}</h2>
          <p className="fig-lede">{cms.homeSitesIntro}</p>
          {sites.length > 0 && (
            <div className="fig-grid fig-grid--3">
              {sites.map((site) => {
                const verified = site.coordinatesVerified && !site.placeholder;
                return (
                  <article className="fig-photo-card fig-photo-card--site" key={site.id}>
                    <img src={site.imageKey ? mediaUrl(site.imageKey) : "/img/design/cockpit-window.webp"} alt={site.alt[locale]} width="1200" height="800" loading="lazy"
                      style={{ objectPosition: `${site.focalX}% ${site.focalY}%` }} />
                    <div>
                      <h3>{site.name[locale]}</h3>
                      {site.desc?.[locale] && <p>{site.desc[locale]}</p>}
                      <div className="fig-site__foot">
                        {verified ? <span className="fig-site__coords">{site.lat.toFixed(6)},<br />{site.lng.toFixed(6)}</span> : <span />}
                        {verified
                          ? <a className="fig-pin-link fig-pin-link--small" href={`https://www.google.com/maps/search/?api=1&query=${site.lat},${site.lng}`} target="_blank" rel="noreferrer">{h.directions}</a>
                          : <Link className="fig-pin-link fig-pin-link--small" href={`/${locale}/estimate`}>{cms.navEstimate}</Link>}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export async function generateMetadata(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  return withSeo(locale, "");
}
