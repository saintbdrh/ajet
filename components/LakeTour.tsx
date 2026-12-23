"use client";
import Link from "next/link";
import { useBrowserValue } from "@/lib/use-browser-value";
import { tourPrice, tourStops, tourVariants, type TourData } from "@/lib/route-data";
import type { SiteText } from "@/lib/cms-fields";
import type { Locale } from "@/lib/i18n";
import RollLabel from "@/components/RollLabel";
import { pageText } from "@/lib/text/page-text";

export type LakeText = Pick<SiteText, "lakeTitle" | "lakeLegend" | "lakeNotice" | "lakeCta">;

/* Positions on an illustrated route map (percent of the stage). This is a schematic of the
   stop order, not a geographic or operational flight path; there are no verified coordinates. */
// Six stops on the drawn line. The middle three carry their label above the dot, so they stay clear of each other and of the
// price panel in the lower right corner (Kherkhluur added 23 December 2026).
// On a phone the map is tall and narrow, so those three put their label beside the dot instead, on alternating sides (`phone`).
const pins: { x: number; y: number; side: "right" | "left" | "above"; phone?: "left" | "right" }[] = [
  { x: 9, y: 80, side: "right" },    // ZMUB
  { x: 29, y: 64, side: "right" },   // Tuul River area or central Ulaanbaatar
  { x: 43, y: 54.5, side: "above", phone: "left" },    // Yestii hot springs
  { x: 56.7, y: 48.8, side: "above", phone: "right" }, // Kherkhluur
  { x: 70, y: 38, side: "above", phone: "left" },      // Minj River area
  { x: 88, y: 20, side: "left" },    // Khagiin Khar Lake
];
const outbound = "M 90 448 C 190 420, 230 380, 290 358 S 420 300, 500 291 S 640 230, 700 213 S 820 140, 880 112";
const inbound = "M 880 112 C 800 230, 600 400, 290 358 C 210 420, 150 470, 90 448";

export default function LakeTour({ locale, cms, tour }: { locale: Locale; cms: LakeText; tour: TourData }) {
  const variants = tourVariants(tour);
  const route = variants[0] ?? "";
  const motion = useBrowserValue(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches, false);
  const mn = locale === "mn";
  const stops = tourStops(tour, locale, route || null);
  const price = tourPrice(tour);

  return (
    <section id="khagiin-khar" className="lake-tour section" aria-labelledby="lake-title">
      <div className="wrap">
        <div className="lake-head">
          <h2 id="lake-title">{cms.lakeTitle}</h2>
          {/* The choice between the two starting points was removed at the client's request (23 December 2026): the map shows the
              first version (Tuul River area). */}
        </div>

        <div className="lake-board">
        <div className="lake-stage">
          {/* Our own A-JET photo, so the map needs no photo credit (the Wikimedia one it replaced did; 23 December 2026). */}
          <img className="lake-stage__photo" src="/img/ajet/ec145-river-valley.webp" srcSet="/img/ajet/w800/ec145-river-valley.webp 800w, /img/ajet/w1200/ec145-river-valley.webp 1200w, /img/ajet/ec145-river-valley.webp 1344w" sizes="(max-width: 760px) 100vw, 1100px" alt="" width="1344" height="752" loading="lazy" />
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
            <div key={index} className={`lake-pin${pin.side === "right" ? "" : ` lake-pin--${pin.side}`}${pin.phone ? ` lake-pin--phone-${pin.phone}` : ""}${index === pins.length - 1 ? " lake-pin--goal" : ""}`} style={{ left: `${pin.x}%`, top: `${pin.y}%` }} aria-hidden="true">
              <span className="lake-pin__dot">{index + 1}</span>
              <span className="lake-pin__label">{stops[index]}</span>
            </div>
          ))}
          <p className="lake-stage__note">{pageText[locale].lakeTour.schematicNotTheActual}</p>
        </div>

          <aside className="lake-fare" aria-label={pageText[locale].lakeTour.tourPrice}>
            {price && <>
              <p>{pageText[locale].lakeTour.totalFor.replace("{n}", String(price.party))}</p>
              <strong>{price.total.toLocaleString("en-US")} <small>{price.currency}</small></strong>
              <p>{pageText[locale].lakeTour.perPersonIn.replace("{n}", String(price.party))} <b>{price.perPerson.toLocaleString("en-US", { minimumFractionDigits: 2 })} {price.currency}</b></p>
            </>}
            <Link className="btn" href={`/${locale}/quote?service=charter&tour=${tour.id}&via=${route}`}><RollLabel>{cms.lakeCta}</RollLabel></Link>
          </aside>
        </div>

        <ol className="sr-only" aria-live="polite" aria-label={cms.lakeLegend}>
          {stops.map((stop, index) => <li key={index}>{stop}</li>)}
        </ol>
        <p className="lake-notice">{cms.lakeNotice}</p>

      </div>
    </section>
  );
}
