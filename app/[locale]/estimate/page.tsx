import { withSeo } from "@/lib/seo";
import Link from "next/link";
import ExperienceCollection from "@/components/ExperienceCollection";
import Value from "@/components/Value";
import LakeTour from "@/components/LakeTour";
import { notFound } from "next/navigation";
import FlightPlanner from "@/components/FlightPlanner";
import { pickText } from "@/lib/cms-fields";
import { getDestinations, getFleet, getMediaSlots, getSiteText, mediaUrl, slotStill, variedSlots } from "@/lib/content";
import { isLocale, t } from "@/lib/i18n";
import { getWeather } from "@/lib/weather";
import { plannerCopy, referencePlaces, plannerEnquiry, type PlannerPoint } from "@/lib/planner";

async function baseMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return { title: locale === "mn" ? "Аяллаа төлөвлөх" : "Plan your journey", description: isLocale(locale) ? plannerCopy[locale].intro : "" };
}
export default async function Estimate({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string,string|string[]|undefined>> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [destinations, fleet, query, cms, slots] = await Promise.all([getDestinations(), getFleet(), searchParams, getSiteText(locale), getMediaSlots()]);
  const d = t(locale);
  const dest = destinations;
  const fallbackPhotos = variedSlots(slots, Math.max(dest.length, 1));
  const wx = await Promise.all(dest.map((p) => getWeather(p.lat, p.lng)));
  const places: PlannerPoint[] = referencePlaces.map((p) => ({ id: p.id, name: p[locale], lat: p.lat, lng: p.lng }));
  for (const p of destinations.filter((p) => !p.placeholder && p.coordinatesVerified)) {
    const point = { id: p.id, name: p.name[locale], lat: p.lat, lng: p.lng };
    const index = places.findIndex((item) => item.id === p.id);
    if (index === -1) places.push(point); else places[index] = point;
  }
  const aircraft = fleet.filter((a) => !a.placeholder && a.seats && a.seats > 0).map((a) => ({ name: a.name, seats: Math.min(a.seats!, 20), image: "/img/ajet/ec145-rooftop.webp" }));
  const parsed = plannerEnquiry(query, locale, fleet.filter(a => !a.placeholder));
  const initialJourney = parsed ? {
    from: { id: "custom-from", name: parsed.from, lat: Number(query.fromLat), lng: Number(query.fromLng) },
    to: { id: "custom-to", name: parsed.to, lat: Number(query.toLat), lng: Number(query.toLng) },
    roundTrip: parsed.roundTrip, pax: parsed.pax, date: parsed.date, waiting: String(query.waiting), aircraft: parsed.aircraft,
  } : undefined;
  if(initialJourney) {
    for(const target of ["from","to"] as const) {
      const point=initialJourney[target];
      const known=places.find(p => Math.abs(p.lat-point.lat)<.00001 && Math.abs(p.lng-point.lng)<.00001);
      if(known)initialJourney[target]=known;
    }
  }
  return <>
    <FlightPlanner locale={locale} places={places} aircraft={aircraft.length ? aircraft : [{ name: "Airbus EC145", seats: 8 }]} initialJourney={initialJourney} cms={pickText(cms, ["plannerTitle", "plannerTourLink"])} />
    <section className="section tours-intro" id="tours" aria-labelledby="tours-title">
      <div className="wrap section__head"><h2 id="tours-title">{cms.toursTitle}</h2></div>
    </section>
    <LakeTour locale={locale} cms={pickText(cms, ["lakeTitle", "lakeLegend", "lakeNotice", "lakeCta"])} />
    <ExperienceCollection locale={locale} cms={cms} />
      <section className="section section--alt" id="places" aria-labelledby="places-title">
        <div className="wrap">
          <div className="section__head"><div><p className="eyebrow">{cms.destKicker}</p><h2 id="places-title">{cms.destTitle}</h2></div><p>{cms.destIntro}</p></div>
          <div className="notes">
            {dest.some((point) => point.placeholder) && <p className="note">{d.dest.locationDisclaimer}</p>}
            {wx.some((weather) => weather?.status === "available") && <p className="note">{d.dest.disclaimer}</p>}
          </div>
          <div className="destgrid destgrid--page">
            {dest.map((place, index) => (
              <article key={place.id} className="place rv">
                <div className="place__media">
                  <img
                    src={place.imageKey ? mediaUrl(place.imageKey) : mediaUrl(slotStill(fallbackPhotos[index % fallbackPhotos.length]))}
                    alt={place.alt[locale]}
                    loading="lazy"
                    style={{ objectPosition: `${place.focalX}% ${place.focalY}%` }}
                  />
                </div>
                <div className="place__body">
                  <h2>{place.name[locale]}</h2>
                  {place.desc?.[locale] && <p>{place.desc[locale]}</p>}

                  <dl className="place__meta">
                    <div><dt>{d.dest.time}</dt><dd><Value>{d.dest.pending}</Value></dd></div>
                    {wx[index]?.status === "available" && (
                      <div>
                        <dt>{d.dest.wx}</dt>
                        <dd>{wx[index].tempC} °C · {wx[index].windMs} {d.dest.ms}</dd>
                      </div>
                    )}
                  </dl>

                  {wx[index]?.status === "available" && (
                    <p className="note">
                      {d.dest.wxObserved}:{" "}
                      <time dateTime={wx[index].observedAt}>
                        {new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : "en-US", {
                          dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ulaanbaatar",
                        }).format(new Date(wx[index].observedAt))}
                      </time>
                      {Date.now() - Date.parse(wx[index].observedAt) > 2 * 60 * 60 * 1000 && ` · ${d.dest.wxStale}`}
                    </p>
                  )}
                  {wx[index]?.status === "unavailable" && <p className="note">{d.dest.wxUnavailable}</p>}
                  {place.placeholder && <p className="note">{d.sample}</p>}
                  {!place.placeholder && !place.coordinatesVerified && <p className="note">{d.dest.coordinatesPending}</p>}
                  {place.coordinatesVerified && place.coordinateSource && (
                    <p className="note"><a href={place.coordinateSource} target="_blank" rel="noreferrer">Coordinate source</a></p>
                  )}

                  <Link href={`/${locale}/quote`} className="link-arrow">{cms.ctaButton}</Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="cta cta--compact">
        <div className="wrap">
          <h2>{cms.ctaTitle}</h2>
          <p className="lede">{cms.ctaSub}</p>
          <Link href={`/${locale}/quote`} className="btn">{cms.ctaButton}</Link>
        </div>
      </section>
  </>;
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale } = await props.params;
  return withSeo(locale, "/estimate", await baseMetadata(props));
}
