"use client";
import Link from "next/link";
import { useState } from "react";
import type { SiteText } from "@/lib/cms-fields";
import type { Locale } from "@/lib/i18n";
import { experienceCopy, expressItinerary, type LandingSite } from "@/lib/experiences";

export type ExpressText = Pick<SiteText, "expressRequest" | "expressPickup" | "expressFlightNote">;

export default function AirportExpress({ locale, cms, sites }: { locale: Locale; cms: ExpressText; sites: readonly LandingSite[] }) {
  const d = experienceCopy[locale];
  const [direction, setDirection] = useState("to-city");
  const [site, setSite] = useState<string>(sites[0]?.id ?? "");
  const route = expressItinerary(locale, site, direction, sites);
  const query = new URLSearchParams({ service: "airport-express", site, direction });
  return <div className="express-planner">
    <div className="express-direction" role="group" aria-label={locale === "mn" ? "Нислэгийн чиглэл" : "Transfer direction"}>
      <button type="button" aria-pressed={direction === "to-city"} onClick={() => setDirection("to-city")}>{d.toCity}</button>
      <button type="button" aria-pressed={direction === "to-airport"} onClick={() => setDirection("to-airport")}>{d.toAirport}</button>
    </div>
    <label className="express-select">{d.citySite}<select value={site} onChange={(event) => setSite(event.target.value)}>{sites.map((place) => <option key={place.id} value={place.id}>{place[locale]}</option>)}</select></label>
    <div className="express-route" aria-live="polite"><div><span>01</span><h3>{route.from}</h3></div><span className="express-route__line" aria-hidden="true">↓</span><div><span>02</span><h3>{route.to}</h3></div></div>
    <div className="express-summary"><div><strong>{d.duration}</strong><span>{d.durationLabel}</span></div><Link className="btn" href={`/${locale}/quote?${query}`}>{cms.expressRequest}</Link></div>
    <p className="note">{cms.expressPickup}</p><p className="note">{cms.expressFlightNote}</p>
  </div>;
}
