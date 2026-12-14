"use client";
import Link from "next/link";
import { useState } from "react";
import { useBrowserValue } from "@/lib/use-browser-value";
import { tourPrice, tourStops, tourVariantName, tourVariants, type TourData } from "@/lib/route-data";
import { placePhotos } from "@/lib/place-photos";
import type { SiteText } from "@/lib/cms-fields";
import type { Locale } from "@/lib/i18n";
import RollLabel from "@/components/RollLabel";
import { pageText } from "@/lib/text/page-text";

export type LakeText = Pick<SiteText, "lakeTitle" | "lakeLegend" | "lakeNotice" | "lakeCta">;

/* Positions on an illustrated route map (percent of the stage). This is a schematic of the
   stop order, not a geographic or operational flight path; there are no verified coordinates. */
const pins = [
  { x: 9, y: 80 },  // ZMUB
  { x: 29, y: 64 }, // Tuul River area or central Ulaanbaatar
  { x: 50, y: 52 }, // Yestii hot springs
  { x: 70, y: 38 }, // Minj River area
  { x: 88, y: 20 }, // Khagiin Khar Lake
];
const outbound = "M 90 448 C 190 420, 230 380, 290 358 S 420 300, 500 291 S 640 230, 700 213 S 820 140, 880 112";
const inbound = "M 880 112 C 800 230, 600 400, 290 358 C 210 420, 150 470, 90 448";

export default function LakeTour({ locale, cms, tour }: { locale: Locale; cms: LakeText; tour: TourData }) {
  const variants = tourVariants(tour);
  const [route, setRoute] = useState<string>(variants[0] ?? "");
  const motion = useBrowserValue(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches, false);
  const mn = locale === "mn";
  const stops = tourStops(tour, locale, route || null);
  const price = tourPrice(tour);
  const photo = placePhotos.tereljValley;

  return (
    <section id="khagiin-khar" className="lake-tour section" aria-labelledby="lake-title">
      <div className="wrap">
        <div className="lake-head">
          <h2 id="lake-title">{cms.lakeTitle}</h2>
          <div className="lake-switch" role="radiogroup" aria-label={cms.lakeLegend}>
            {variants.map((option) => (
              <button key={option} type="button" role="radio" aria-checked={route === option} onClick={() => setRoute(option)}>{tourVariantName(tour, locale, option)}</button>
            ))}
          </div>
        </div>

        <div className="lake-board">
        <div className="lake-stage">
          <img className="lake-stage__photo" src={photo.src} alt="" width="2000" height="1500" loading="lazy" />
          <svg className="lake-stage__path" viewBox="0 0 1000 560" preserveAspectRatio="none" aria-hidden="true">
            <path className="lake-path lake-path--back" d={inbound} />
            <path className="lake-path lake-path--out" d={outbound} />
            {motion && (
              <g className="lake-heli">
                <circle r="9" />
                <animateMotion dur="9s" repeatCount="indefinite" path={`${outbound} ${inbound.replace(/^M [\d.]+ [\d.]+ /, "")}`} />
              </g>
            )}
          </svg>
          {pins.map((pin, index) => (
            <div key={index} className={`lake-pin${index >= 3 ? " lake-pin--left" : ""}${index === 4 ? " lake-pin--goal" : ""}`} style={{ left: `${pin.x}%`, top: `${pin.y}%` }} aria-hidden="true">
              <span className="lake-pin__dot">{index + 1}</span>
              <span className="lake-pin__label">{stops[index]}</span>
            </div>
          ))}
          <p className="lake-stage__note">{pageText[mn ? "mn" : "en"].lakeTour.schematicNotTheActual}</p>
        </div>

          <aside className="lake-fare" aria-label={pageText[mn ? "mn" : "en"].lakeTour.tourPrice}>
            {price && <>
              <p>{pageText[mn ? "mn" : "en"].lakeTour.totalFor.replace("{n}", String(price.party))}</p>
              <strong>{price.total.toLocaleString("en-US")} <small>{price.currency}</small></strong>
              <p>{pageText[mn ? "mn" : "en"].lakeTour.perPersonIn.replace("{n}", String(price.party))} <b>{price.perPerson.toLocaleString("en-US", { minimumFractionDigits: 2 })} {price.currency}</b></p>
            </>}
            <Link className="btn" href={`/${locale}/quote?service=charter&tour=${tour.id}&via=${route}`}><RollLabel>{cms.lakeCta}</RollLabel></Link>
          </aside>
        </div>

        <ol className="sr-only" aria-live="polite" aria-label={cms.lakeLegend}>
          {stops.map((stop, index) => <li key={index}>{stop}</li>)}
        </ol>
        <p className="lake-notice">{cms.lakeNotice}</p>
        {/* The licence asks for the credit where the photo is shown, so it sits here rather than in every page's footer. */}
        <p className="lake-credit">{pageText[mn ? "mn" : "en"].lakeTour.photo}: <a href={photo.source} target="_blank" rel="noreferrer">{photo.author}</a> ({photo.license}), Wikimedia Commons</p>
      </div>
    </section>
  );
}
