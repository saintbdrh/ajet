import { withSeo } from "@/lib/seo";
import LakeTour from "@/components/LakeTour";
import { notFound } from "next/navigation";
import FlightPlanner from "@/components/FlightPlanner";
import { pickText } from "@/lib/cms-fields";
import { getDestinations, getFleet, getSiteText } from "@/lib/content";
import { isLocale } from "@/lib/i18n";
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
  const [destinations, fleet, query, cms, referenceBase, lakeTour, routes] = await Promise.all([getDestinations(), getFleet(), searchParams, getSiteText(locale), getReferencePlaces(), getLakeTour(), getPublishedRoutes()]);
  const places = plannerPlaces(locale, destinations, referenceBase);
  const aircraft = fleet.filter((a) => !a.placeholder && a.seats && a.seats > 0).map((a) => ({ name: a.name, seats: Math.min(a.seats!, 20), image: "/img/ajet/ec145-rooftop.webp" }));
  const parsed = plannerEnquiry(query, locale, fleet.filter(a => !a.placeholder));
  const initialJourney = parsed ? {
    from: { id: "custom-from", name: parsed.from, lat: Number(query.fromLat), lng: Number(query.fromLng) },
    to: { id: "custom-to", name: parsed.to, lat: Number(query.toLat), lng: Number(query.toLng) },
    roundTrip: parsed.roundTrip, pax: parsed.pax, date: parsed.date, time: parsed.time, waiting: parsed.waiting, aircraft: parsed.aircraft,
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
  </>;
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale } = await props.params;
  return withSeo(locale, "/estimate", await baseMetadata(props));
}
