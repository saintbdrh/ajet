import { withSeo } from "@/lib/seo";
import Link from "next/link";
import LakeTour from "@/components/LakeTour";
import { notFound } from "next/navigation";
import FlightPlanner from "@/components/FlightPlanner";
import { pickText } from "@/lib/cms-fields";
import { getDestinations, getFleet, getMediaSlots, getSiteText, mediaUrl, slotStill, variedSlots } from "@/lib/content";
import { isLocale, t } from "@/lib/i18n";
import { getWeather } from "@/lib/weather";
import { plannerCopy, plannerEnquiry, plannerPlaces } from "@/lib/planner";
import { getLakeTour, getPublishedRoutes, getReferencePlaces } from "@/lib/routes";
import { planCopy } from "@/lib/home-copy";
import { pageText } from "@/lib/text/page-text";

async function baseMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return { title: pageText[locale === "mn" ? "mn" : "en"].estimate.planYourJourney, description: isLocale(locale) ? plannerCopy[locale].intro : "" };
}
export default async function Estimate({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string,string|string[]|undefined>> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [destinations, fleet, query, cms, slots, referenceBase, lakeTour, routes] = await Promise.all([getDestinations(), getFleet(), searchParams, getSiteText(locale), getMediaSlots(), getReferencePlaces(), getLakeTour(), getPublishedRoutes()]);
  const d = t(locale);
  const dest = destinations;
  const fallbackPhotos = variedSlots(slots, Math.max(dest.length, 1));
  const wx = await Promise.all(dest.map((p) => getWeather(p.lat, p.lng)));
  const places = plannerPlaces(locale, destinations, referenceBase);
  const aircraft = fleet.filter((a) => !a.placeholder && a.seats && a.seats > 0).map((a) => ({ name: a.name, seats: Math.min(a.seats!, 20), image: "/img/ajet/ec145-rooftop.webp" }));
  const parsed = plannerEnquiry(query, locale, fleet.filter(a => !a.placeholder));
  const initialJourney = parsed ? {
    from: { id: "custom-from", name: parsed.from, lat: Number(query.fromLat), lng: Number(query.fromLng) },
    to: { id: "custom-to", name: parsed.to, lat: Number(query.toLat), lng: Number(query.toLng) },
    roundTrip: parsed.roundTrip, pax: parsed.pax, date: parsed.date, waiting: parsed.waiting, aircraft: parsed.aircraft,
  } : undefined;
  if(initialJourney) {
    for(const target of ["from","to"] as const) {
      const point=initialJourney[target];
      const known=places.find(p => Math.abs(p.lat-point.lat)<.00001 && Math.abs(p.lng-point.lng)<.00001);
      if(known)initialJourney[target]=known;
    }
  }
  return <>
    <header className="fig-wrap nd-pagehead nd-pagehead--plan"><h1 className="nd-page-title">{cms.plannerTitle}</h1><p className="nd-lede">{planCopy[locale].intro}</p></header>
    <div className="nd-planner"><FlightPlanner titled locale={locale} places={places} aircraft={aircraft.length ? aircraft : [{ name: "Airbus EC145", seats: 8 }]} initialJourney={initialJourney} routes={routes.map((route) => ({ id: route.id, name: locale === "mn" ? route.nameMn : route.nameEn, from: route.from.id, to: route.to.id, minutes: route.minutes, note: locale === "mn" ? route.noteMn : route.noteEn, price: route.priceLabel }))} cms={pickText(cms, ["plannerTitle"])} /></div>
    <LakeTour locale={locale} tour={lakeTour} cms={pickText(cms, ["lakeTitle", "lakeLegend", "lakeNotice", "lakeCta"])} />
      <section className="section section--alt" id="places" aria-labelledby="places-title">
        <div className="wrap">
          <div className="section__head"><div><p className="eyebrow">{cms.destKicker}</p><h2 id="places-title">{cms.destTitle}</h2></div></div>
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

                  {wx[index]?.status === "available" && (
                    <dl className="place__meta">
                      <div><dt>{d.dest.wx}</dt><dd>{wx[index].tempC} °C · {wx[index].windMs} {d.dest.ms}</dd></div>
                    </dl>
                  )}

                  {wx[index]?.status === "available" && (
                    <p className="note">
                      {d.dest.wxObserved}:{" "}
                      <time dateTime={wx[index].observedAt}>
                        {new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : "en-US", {
                          dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ulaanbaatar",
                        }).format(new Date(wx[index].observedAt))}
                      </time>
                      {wx[index].stale && ` · ${d.dest.wxStale}`}
                    </p>
                  )}
                  {wx[index]?.status === "unavailable" && <p className="note">{d.dest.wxUnavailable}</p>}
                  {!place.placeholder && !place.coordinatesVerified && <p className="note">{d.dest.coordinatesPending}</p>}
                  {place.coordinatesVerified && place.coordinateSource && (
                    <p className="note"><a href={place.coordinateSource} target="_blank" rel="noreferrer">Coordinate source</a></p>
                  )}
                </div>
              </article>
            ))}
          </div>
          <div className="places__cta"><Link href={`/${locale}/quote`} className="link-arrow">{cms.ctaButton}</Link></div>
        </div>
      </section>

  </>;
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale } = await props.params;
  return withSeo(locale, "/estimate", await baseMetadata(props));
}
