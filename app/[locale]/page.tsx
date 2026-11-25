import ShopSection from "@/components/sections/ShopSection";
import LoungeSection from "@/components/sections/LoungeSection";
import SlotImage from "@/components/SlotImage";
import { withSeo } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import AircraftSlider, { type SlideAircraft } from "@/components/home/AircraftSlider";
import HeroClouds from "@/components/home/HeroClouds";
import ServiceIcon from "@/components/home/ServiceIcon";
import { serviceCards } from "@/lib/service-text";
import { getDestinations, getFleet, getMediaSlots, getSiteText, mediaUrl } from "@/lib/content";
import { photoProps } from "@/lib/photos";
import { getDatabase } from "@/lib/db";
import { getPublicStats } from "@/lib/flight-stats";
import { isLocale, t } from "@/lib/i18n";
import { contactPhones } from "@/lib/phone";
import { plannerPlaces } from "@/lib/planner";
import { tourPriceLabel } from "@/lib/route-data";
import { getLakeTour, getReferencePlaces } from "@/lib/routes";
import FactsBand from "@/components/home/FactsBand";
import PersonalJourneys from "@/components/home/PersonalJourneys";
import HashScroll from "@/components/home/HashScroll";
import QuoteBar from "@/components/home/QuoteBar";
import CharterSection from "@/components/sections/CharterSection";
import FleetShowcase from "@/components/sections/FleetShowcase";
import PopularTours from "@/components/sections/PopularTours";
import { Fragment, type ReactNode } from "react";
import { getHiddenItems, getLayoutOrders } from "@/lib/layout";
import { applyOrder, defaultOrder } from "@/lib/layout-order";

// Home page, built from the Figma design "Desktop - 10" (November 2026).
// Layout and type follow the design; content and links are the site's own features.

const isRealPhone = (value: string) => !!value.trim() && !value.includes("[") && value.trim() !== "+976 7000 0000";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const db = await getDatabase();
  const [cms, fleet, destinations, stats, orders, slots, referenceBase, lakeTour, hidden] = await Promise.all([
    getSiteText(locale),
    getFleet(),
    getDestinations(),
    db ? getPublicStats(db).catch((error) => { console.error("[home] Flight statistics unavailable", error); return null; }) : Promise.resolve(null),
    getLayoutOrders(),
    getMediaSlots(),
    getReferencePlaces(),
    getLakeTour(),
    getHiddenItems(),
  ]);
  const h = t(locale).home;
  const mn = locale === "mn";

  const realAircraft = fleet.filter((item) => !item.placeholder);
  const slides: SlideAircraft[] = realAircraft.length
    ? realAircraft.map((item) => ({ id: item.id, name: item.name, desc: item.desc?.[locale] ?? "" }))
    : [{ id: "ec145", name: "Airbus EC145", desc: mn
      ? "EC145 нисдэг тэрэгний тохиргоо болон боломжийг хүсэлт бүрээр баталгаажуулна."
      : "The EC145 cabin and aircraft availability are confirmed for every request." }];
  const phone = isRealPhone(cms.contactPhone) ? cms.contactPhone.trim() : null;

  const ways = [
    ...serviceCards(locale, cms).map((service) => ({ id: service.id, title: service.name, body: service.body, href: `/${locale}/services/${service.id}` })),
    { id: "transfers", title: cms.transfersName, body: cms.homeWaysTransfersBody, href: `/${locale}/services/transfers` },
    { id: "express", title: cms.navAirportExpress, body: cms.homeWaysExpressBody, href: `/${locale}/airport-express` },
    { id: "lake", title: cms.lakeTitle, body: cms.homeWaysLakeBody, href: `/${locale}/estimate#khagiin-khar`, price: tourPriceLabel(lakeTour, locale) },
  ];
  const why = [
    { id: "why1", title: cms.homeWhy1Title, body: cms.homeWhy1Text },
    { id: "why2", title: cms.homeWhy2Title, body: cms.homeWhy2Text },
    { id: "why3", title: cms.homeWhy3Title, body: cms.homeWhy3Text },
  ];
  const journeys = [
    { id: "journey1", title: cms.homeJourney1Title, body: cms.homeJourney1Text, href: `/${locale}/airport-express` },
    { id: "journey2", title: cms.homeJourney2Title, body: cms.homeJourney2Text, href: `/${locale}/services/photography` },
    { id: "journey3", title: cms.homeJourney3Title, body: cms.homeJourney3Text, href: `/${locale}/estimate#khagiin-khar`, price: tourPriceLabel(lakeTour, locale) },
  ];
  const places = plannerPlaces(locale, destinations, referenceBase);
  const sites = destinations.slice(0, 3);
  const showStats = !!stats && stats.total_flights > 0;
  const number = (value: number) => new Intl.NumberFormat(mn ? "mn-MN" : "en-US", { maximumFractionDigits: 0 }).format(value);

  return (
    <div className="fig-home">
      <HashScroll />
      <div id="home" className="onepage-section">
      {/* Hero */}
      <section className="fig-hero" aria-labelledby="hero-title">
        <SlotImage className="fig-hero__photo" slots={slots} slot="home-hero" locale={locale} width="2400" height="1614" fetchPriority="high" />
        <HeroClouds />
        <div className="fig-wrap fig-hero__copy">
          <h1 id="hero-title">{cms.homeTitle}</h1>
          <div className="fig-hero__actions">
            <Link className="fig-button fig-button--light" href={`/${locale}/quote`}>{mn ? "Үнийн санал авах" : "Request a quote"}</Link>
            <a className="fig-button fig-button--outline" href="#charter">{mn ? "Дэлгэрэнгүй" : "Learn more"}</a>
          </div>
          <QuoteBar locale={locale} places={places} text={h.bar} />
        </div>
      </section>

      {/* The company's key numbers: each counts up when it scrolls into view. Only supplied numbers show; the flight hours come from the
          recorded flights, and appear once there are any. */}


      {/* The page's sections, in one arrangeable list (home.page): how it works first, then the facts and services, the
          aircraft and planning. Some start hidden for a minimal page (lib/layout-order.ts defaultHidden); an editor can
          show them again from the website editor. */}
      <div className="fig-home__parts" data-ajet-list="home.page">
        {applyOrder<{ id: string; node: ReactNode }>([
        { id: "care", node: (
          <>
<PersonalJourneys locale={locale} cms={cms} section="care" />
          </>
        ) },
        { id: "band", node: (
          <>
<div className="fig-band" data-ajet-list="home.band">
        {/* The sections of the band can be arranged in the editor (home.band); each is one entry below. */}
        {applyOrder<{ id: string; node: ReactNode }>([
        { id: "facts", node: <FactsBand cms={cms} /> },
        { id: "why", node: (
        /* Why choose us */
        <section className="fig-section" data-ajet-item="why" aria-labelledby="why-title">
          <div className="fig-wrap">
            <h2 id="why-title" className="fig-title">{cms.homeWhyTitle}</h2>
            <div className="fig-grid fig-grid--3" data-ajet-list="home.why">
              {applyOrder(why, orders["home.why"], (item) => item.id, hidden["home.why"]).map((item) => (
                <article className="fig-photo-card fig-photo-card--why" key={item.id} data-ajet-item={item.id}>
                  <SlotImage slots={slots} slot={item.id.replace("why", "home-why-")} locale={locale} width="1200" height="646" loading="lazy" />
                  <div><h3>{item.title}</h3><p>{item.body}</p></div>
                </article>
              ))}
            </div>
          </div>
        </section>
        ) },
        { id: "more", node: (
        /* More than the flight */
        <section className="fig-section fig-split" data-ajet-item="more" aria-labelledby="more-title">
          <div className="fig-wrap fig-split__inner">
            <div className="fig-split__copy">
              <h2 id="more-title" className="fig-title">{cms.homeEditorialTitle}</h2>
              <p className="fig-lede">{cms.homeEditorialBody}</p>
              <Link className="fig-button fig-button--dark" href={`/${locale}/services`}>{cms.homeEditorialButton}</Link>
            </div>
            <SlotImage className="fig-split__image" slots={slots} slot="home-cabin" locale={locale} width="1400" height="1008" loading="lazy" />
          </div>
        </section>
        ) },
        { id: "journeys", node: (
        /* Next journey */
        <section className="fig-section" data-ajet-item="journeys" aria-labelledby="journeys-title">
          <div className="fig-wrap">
            <div className="fig-heading-row">
              <h2 id="journeys-title" className="fig-title">{cms.homeJourneysTitle}</h2>
              <span className="fig-heading-rule" aria-hidden="true"><img src="/img/brand/ajet-symbol.svg" alt="" width="34" height="24" /></span>
            </div>
            <div className="fig-grid fig-grid--3" data-ajet-list="home.journeys">
              {applyOrder(journeys, orders["home.journeys"], (item) => item.id, hidden["home.journeys"]).map((item) => (
                <Link className="fig-photo-card fig-photo-card--journey" href={item.href} key={item.id} data-ajet-item={item.id}>
                  <SlotImage slots={slots} slot={item.id.replace("journey", "home-journey-")} locale={locale} width="1400" height="800" loading="lazy" />
                  <div>{"price" in item && item.price && <span className="fig-price">{item.price}</span>}<h3>{item.title}</h3><p>{item.body}</p><span className="fig-more">{cms.homeJourneyLink} <span aria-hidden="true">→</span></span></div>
                </Link>
              ))}
            </div>
          </div>
        </section>
        ) },
        { id: "signature", node: <PersonalJourneys locale={locale} cms={cms} section="signature" slots={slots} /> },
        { id: "ways", node: (
        /* Six ways */
        <section className="fig-section" data-ajet-item="ways" aria-labelledby="ways-title">
          <div className="fig-wrap">
            <h2 id="ways-title" className="fig-title">{cms.homeWaysTitle}</h2>
            <p className="fig-lede fig-lede--wide">{cms.homeWaysIntro}</p>
            <div className="fig-grid fig-grid--3" data-ajet-list="home.ways">
              {applyOrder(ways, orders["home.ways"], (item) => item.id, hidden["home.ways"]).map((item) => (
                <Link className="fig-card" href={item.href} key={item.id} data-ajet-item={item.id}>
                  <ServiceIcon id={item.id} />
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                  {"price" in item && item.price && <span className="fig-price">{item.price}</span>}
                </Link>
              ))}
            </div>
          </div>
        </section>
        ) },
        ], orders["home.band"], (item) => item.id, hidden["home.band"]).map((item) => <Fragment key={item.id}>{item.node}</Fragment>)}
      </div>
          </>
        ) },
        { id: "tours", node: <PopularTours locale={locale} /> },
        { id: "aircraft", node: (
          <>
{/* Aircraft */}
      <AircraftSlider photo={photoProps(slots, "home-aircraft", locale)} aircraft={slides} bookLabel={cms.homeAircraftBook} quoteHref={`/${locale}/quote`} prevLabel={h.aircraftPrev} nextLabel={h.aircraftNext} />
          </>
        ) },
        { id: "plan", node: (
          <>
{/* Plan anywhere: the design's large photo band, with real flight statistics when there are any */}
      <section className="fig-feature" aria-labelledby="plan-title">
        <SlotImage className="fig-feature__photo" slots={slots} slot="home-plan" locale={locale} width="2400" height="2347" loading="lazy" />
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
          </>
        ) },
        { id: "audience", node: (
          <>
<PersonalJourneys locale={locale} cms={cms} section="audience" />
          </>
        ) },
        { id: "sites", node: (
          <>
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
          </>
        ) },
        { id: "closing", node: <PersonalJourneys locale={locale} cms={cms} section="closing" /> },
        ], orders["home.page"] ?? defaultOrder["home.page"], (item) => item.id, hidden["home.page"]).map((item) => <div key={item.id} className="fig-home__part" data-ajet-item={item.id}>{item.node}</div>)}
      </div>

      </div>

      {/* The page in menu order. Each section also keeps its own page where it has one. */}
      <CharterSection locale={locale} />
      <FleetShowcase locale={locale} />
      <ShopSection locale={locale} />
      <section className="fig-section enquiry-steps" aria-labelledby="enquiry-title">
        <div className="fig-wrap">
          <p className="eyebrow">{mn ? "НИСЛЭГЭЭ ТӨЛӨВЛӨЕ" : "LET’S PLAN YOUR FLIGHT"}</p>
          <h2 className="fig-title" id="enquiry-title">{mn ? "Газардах мөч хүртэл\nгуравхан алхам." : "Three steps to\nthe moment you land."}</h2>
          <ol className="enquiry-steps__grid">
            {(mn ? [
              ["Мөчөө хэлээрэй", "Хаашаа, хэзээ, хэдүүлээ нисэх вэ. Эхлэхэд ойролцоо төлөвлөгөө ч хангалттай."],
              ["Бид нислэгийг төлөвлөнө", "Манай баг чиглэл, цаг агаар, буух талбайг нягталж, үнийн саналыг бичгээр илгээнэ."],
              ["Та зүгээр л ирээрэй", "Баталгаажуулсны дараа газардах хүртэл бүх зүйлийг бид хариуцна."],
            ] : [
              ["Tell us the moment", "Where, when and who is flying. A rough plan is enough to begin."],
              ["We plan the flight", "Our team checks the route, the weather and the landing site, then sends a clear written quote."],
              ["You simply arrive", "Once you confirm, everything until touchdown is ours to take care of."],
            ]).map(([title, body], i) => <li key={title}><span>0{i + 1}</span><h3>{title}</h3><p>{body}</p></li>)}
          </ol>
          <Link className="fig-button fig-button--light" href={`/${locale}/quote`}>{mn ? "Үнийн санал авах" : "Request a quote"} <span aria-hidden="true">↗</span></Link>
          <p className="enquiry-steps__note">{mn ? "Хүсэлт илгээх нь захиалга баталгаажуулсан гэсэн үг биш." : "Sending an enquiry does not confirm a booking."}</p>
        </div>
      </section>
      <LoungeSection locale={locale} />
    </div>
  );
}

export async function generateMetadata(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  return withSeo(locale, "");
}
