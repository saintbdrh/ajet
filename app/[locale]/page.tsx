import { withSeo } from "@/lib/seo";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import HeroPhotos from "@/components/HeroPhotos";
import { placePhotos } from "@/lib/place-photos";
import JourneyProcess from "@/components/JourneyProcess";
import KmFlownStat from "@/components/KmFlownStat";
import { serviceCards } from "@/lib/service-text";
import { getFleet, getSiteText, mediaUrl } from "@/lib/content";
import { getDatabase } from "@/lib/db";
import { getPublicStats } from "@/lib/flight-stats";
import { isLocale } from "@/lib/i18n";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const db = await getDatabase();
  const [cms, fleet, stats] = await Promise.all([
    getSiteText(locale),
    getFleet(),
    db ? getPublicStats(db).catch((error) => { console.error("[home] Flight statistics unavailable", error); return null; }) : Promise.resolve(null),
  ]);
  const mn = locale === "mn";
  const aircraft = fleet.find((item) => !item.placeholder && item.name.toLowerCase().includes("ec145"));
  const verifiedAircraft = aircraft?.specificationsVerified ? aircraft : undefined;

  return (
    <div className="signature-home">
      <section className="studio-return" aria-labelledby="studio-title">
        <div className="studio-return__film"><HeroPhotos locale={locale} /></div>
        <div className="studio-return__copy">
          <p className="eyebrow">{cms.homeKicker}</p>
          <h1 id="studio-title">{cms.homeTitle}</h1>
          <p className="studio-return__intro">{cms.homeIntro}</p>
          <div className="studio-return__actions">
            <Link className="studio-return__primary" href={`/${locale}/estimate`}>{cms.homePrimaryCta}</Link>
            <Link className="studio-return__secondary" href={`/${locale}/fleet`}>{cms.homeSecondaryCta}<span aria-hidden="true">→</span></Link>
          </div>
        </div>
        <div className="studio-return__footer"><span>AIRBUS EC145</span><span>{cms.homeTagline}</span></div>
      </section>

      <section className="site-pathways section" aria-labelledby="services-title">
        <div className="wrap">
          <p className="eyebrow">{cms.homeServicesKicker}</p>
          <h2 id="services-title">{cms.homeServicesTitle}</h2>
          <div className="site-pathways__grid">{serviceCards(locale, cms).map(service => <Link href={`/${locale}/services/${service.id}`} key={service.id}>
            <span className="site-pathways__media"><img src={service.image} alt={service.alt} width="1600" height="1066" loading="lazy" /></span><h3>{service.name}</h3><p>{service.body}</p><span className="site-pathways__link">{cms.homeServiceLink}</span>
          </Link>)}</div>
        </div>
      </section>
      <section className="site-pathways site-pathways--routes section" aria-labelledby="routes-title">
        <div className="wrap"><p className="eyebrow">{cms.homeRoutesKicker}</p><h2 id="routes-title">{cms.homeRoutesTitle}</h2>
          <div className="site-pathways__grid">
            <Link href={`/${locale}/destinations#khagiin-khar`}><span className="site-pathways__media"><img src={placePhotos.tereljRocks.src} alt={placePhotos.tereljRocks.alt[locale]} width="1400" height="930" loading="lazy" /></span><h3>{cms.homeRoute1Title}</h3><p>{cms.homeRoute1Body}</p><span className="site-pathways__link">{cms.homeRoute1Link}</span></Link>
            <Link href={`/${locale}/airport-express`}><span className="site-pathways__media"><img src={placePhotos.airport.src} alt={placePhotos.airport.alt[locale]} width="1400" height="930" loading="lazy" /></span><h3>{cms.homeRoute2Title}</h3><p>{cms.homeRoute2Body}</p><span className="site-pathways__link">{cms.homeRoute2Link}</span></Link>
            <Link href={`/${locale}/estimate`}><span className="site-pathways__media"><img src={placePhotos.steppeNorth.src} alt={placePhotos.steppeNorth.alt[locale]} width="1400" height="930" loading="lazy" /></span><h3>{cms.homeRoute3Title}</h3><p>{cms.homeRoute3Body}</p><span className="site-pathways__link">{cms.homeRoute3Link}</span></Link>
          </div>
        </div>
      </section>
      {stats && <KmFlownStat stats={stats} locale={locale} kicker={cms.homeStatsKicker} />}

      <section className="signature-aircraft" id="fleet">
        <div className="signature-aircraft__copy">
          <p className="eyebrow">{cms.homeAircraftKicker}</p>
          <h2>Airbus<br />EC145</h2>
          <p>{aircraft?.desc?.[locale] ?? (mn
            ? "EC145 нисдэг тэрэгний тохиргоо болон боломжийг хүсэлт бүрээр баталгаажуулна."
            : "The EC145 cabin and aircraft availability are confirmed for every request.")}</p>
          {verifiedAircraft && <div className="signature-aircraft__specs" aria-label={mn ? "Баталгаажсан техникийн үзүүлэлт" : "Verified aircraft specifications"}>
            <div><strong>{verifiedAircraft?.seats ?? "—"}</strong><span>{mn ? "СУУДАЛ" : "SEATS"}</span></div>
            <div><strong>{verifiedAircraft?.cruiseKmh ?? "—"}</strong><span>{mn ? "КМ/ЦАГ" : "CRUISE KM/H"}</span></div>
            <div><strong>{verifiedAircraft?.rangeKm ?? "—"}</strong><span>{mn ? "КМ" : "RANGE KM"}</span></div>
          </div>}
          <Link className="signature-link signature-link--dark" href={`/${locale}/fleet`}>
            {cms.homeAircraftLink}
          </Link>
        </div>
        <div className="signature-aircraft__visual">
          <Image
            src={aircraft?.imageKey ? mediaUrl(aircraft.imageKey) : "/img/ajet-aircraft-side.webp"}
            alt={aircraft?.alt[locale] ?? (mn ? "A-JET EC145 нисдэг тэрэгний хажуу талаас харагдах дүрслэл" : "Side view of the A-JET EC145")}
            width={1800}
            height={800}
            sizes="(max-width: 760px) 100vw, 58vw"
            loading="lazy"
            unoptimized
          />
        </div>
      </section>

      <JourneyProcess locale={locale} cms={cms} />

      <section className="signature-editorial">
        <Image
          className="signature-editorial__image"
          src="/img/ajet/ec145-cabin.webp"
          alt={mn ? "A-JET EC145 нисдэг тэрэгний бүхээг" : "The A-JET EC145 passenger cabin"}
          width={1333}
          height={1030}
          sizes="(max-width: 760px) 100vw, 55vw"
          loading="lazy"
          unoptimized
        />
        <div className="signature-editorial__copy">
          <p className="eyebrow">{cms.homeEditorialKicker}</p>
          <h2>{cms.homeEditorialTitle}</h2>
          <p>{cms.homeEditorialBody}</p>
          <Link className="signature-link signature-link--dark" href={`/${locale}/quote`}>
            {cms.heroCta}
          </Link>
        </div>
      </section>
    </div>
  );
}

export async function generateMetadata(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  return withSeo(locale, "");
}
