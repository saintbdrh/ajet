import { withSeo } from "@/lib/seo";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import StudioHero from "@/components/StudioHero";
import JourneyProcess from "@/components/JourneyProcess";
import { journeyCopy } from "@/lib/journey";
import KmFlownStat from "@/components/KmFlownStat";
import { getFleet, getSiteCopy, mediaUrl } from "@/lib/content";
import { getDatabase } from "@/lib/db";
import { getPublicStats } from "@/lib/flight-stats";
import { isLocale, t } from "@/lib/i18n";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const db = await getDatabase();
  const [copy, fleet, stats] = await Promise.all([
    getSiteCopy(locale),
    getFleet(),
    db ? getPublicStats(db).catch((error) => { console.error("[home] Flight statistics unavailable", error); return null; }) : Promise.resolve(null),
  ]);
  const mn = locale === "mn";
  const d = t(locale, copy);
  const aircraft = fleet.find((item) => !item.placeholder && item.name.toLowerCase().includes("ec145"));
  const verifiedAircraft = aircraft?.specificationsVerified ? aircraft : undefined;

  return (
    <div className="signature-home">
      <section className="studio-return" aria-labelledby="studio-title">
        <div className="studio-return__film"><StudioHero locale={locale} /></div>
        <div className="studio-return__copy">
          <p className="eyebrow">A-JET AVIATION · {mn ? "МОНГОЛ" : "MONGOLIA"}</p>
          <h1 id="studio-title">{mn ? "Монголыг өөр өнцгөөс мэдрээрэй." : "Mongolia, from a different altitude."}</h1>
          <p className="studio-return__intro">{mn ? "Таны хэмнэлээр. Таны хүссэн зүгт. Аялал бүрийг танд зориулж төлөвлөнө." : "Your pace. Your destination. A private journey, considered around you."}</p>
          <div className="studio-return__actions">
            <Link className="studio-return__primary" href={`/${locale}/estimate`}>{mn ? "Аяллаа төлөвлөх" : "Plan your journey"}<span aria-hidden="true">↗</span></Link>
            <Link className="studio-return__secondary" href={`/${locale}/fleet`}>{mn ? "Нисэх парктай танилцах" : "Explore the fleet"}<span aria-hidden="true">→</span></Link>
          </div>
        </div>
        <div className="studio-return__footer"><span>AIRBUS EC145</span><span>{mn ? "ХУВИЙН НИСЛЭГ · ОНЦГОЙ ҮЙЛЧИЛГЭЭ" : "PRIVATE FLIGHTS · PERSONAL SERVICE"}</span></div>
      </section>

      <section className="site-pathways section" aria-labelledby="services-title">
        <div className="wrap">
          <p className="eyebrow">{mn ? "ТАНД ЗОРИУЛСАН ҮЙЛЧИЛГЭЭ" : "ARRANGED AROUND YOU"}</p>
          <h2 id="services-title">{mn ? "Аяллаа бүрэн төлөвлөе." : "Make the journey yours."}</h2>
          <div className="site-pathways__grid">{journeyCopy[locale].services.map(service => <Link href={`/${locale}/services/${service.id}`} key={service.id}>
            <span className="eyebrow">{service.index}</span><h3>{service.name}</h3><p>{service.body}</p><span className="site-pathways__link">{mn ? "Дэлгэрэнгүй" : "Explore service"} ↗</span>
          </Link>)}</div>
        </div>
      </section>
      <section className="site-pathways site-pathways--routes section" aria-labelledby="routes-title">
        <div className="wrap"><p className="eyebrow">{mn ? "АЯЛЛЫН ЧИГЛЭЛ" : "CHOOSE YOUR JOURNEY"}</p><h2 id="routes-title">{mn ? "Хаашаа аялахыг хүсэж байна вэ?" : "Where would you like to go?"}</h2>
          <div className="site-pathways__grid">
            <Link href={`/${locale}/destinations#khagiin-khar`}><h3>{mn ? "Хагийн Хар нуур" : "Khagiin Khar Lake"}</h3><p>{mn ? "Маршрут, багц үнэ болон захиалга баталгаажуулах мэдээлэлтэй танилцаарай." : "Explore the itinerary, published package price and booking notice."}</p><span className="site-pathways__link">{mn ? "Аяллын маршрут" : "View itinerary"} ↗</span></Link>
            <Link href={`/${locale}/airport-express`}><h3>{mn ? "Нисэх буудлын экспресс" : "Airport express"}</h3><p>{mn ? "Нисэх буудал болон хотын буух цэгүүдийн хоорондох үйлчилгээний хүсэлт." : "Request a transfer between the airport and city landing locations."}</p><span className="site-pathways__link">{mn ? "Үйлчилгээтэй танилцах" : "Explore transfers"} ↗</span></Link>
            <Link href={`/${locale}/estimate`}><h3>{mn ? "Өөрийн аяллыг төлөвлөх" : "Your own itinerary"}</h3><p>{mn ? "Чиглэл, огноо, зорчигчдын тоог сонгож, аяллын төлөвлөгөөгөө хүсэлт болгон илгээгээрэй." : "Choose a route, date and group size, then share your plan with our team."}</p><span className="site-pathways__link">{mn ? "Төлөвлөгч нээх" : "Open planner"} ↗</span></Link>
          </div>
        </div>
      </section>
      {stats && <KmFlownStat stats={stats} locale={locale} />}

      <section className="signature-aircraft" id="fleet">
        <div className="signature-aircraft__copy">
          <p className="eyebrow">{mn ? "АЖЛЫН НИСЭХ ХӨЛӨГ" : "THE AIRCRAFT"}</p>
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
            {mn ? "Нисэх парктай танилцах" : "Explore the fleet"} <span aria-hidden="true">↗</span>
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

      <JourneyProcess locale={locale} />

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
          <p className="eyebrow">{mn ? "НИСЛЭГЭЭС ЦААШХИ АЯЛАЛ" : "MORE THAN THE FLIGHT"}</p>
          <h2>{mn ? "Таны аялалд зориулж." : "Considered around you."}</h2>
          <p>{mn
            ? "Чиглэл, хуваарь болон нэмэлт үйлчилгээний хүсэлтээ хуваалцаарай. Манай баг аяллын төлөвлөгөөг хамт боловсруулна."
            : "Share your route, schedule and any additional needs. Our team will shape a thoughtful plan around your journey."}</p>
          <Link className="signature-link signature-link--dark" href={`/${locale}/quote`}>
            {d.hero.cta} <span aria-hidden="true">↗</span>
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
