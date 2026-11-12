"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { lakeStops, lakeTour, lakeTourPrice, type LakeRoute } from "@/lib/lake-tour";
import { placePhotos } from "@/lib/place-photos";
import type { SiteText } from "@/lib/cms-fields";
import type { Locale } from "@/lib/i18n";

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

export default function LakeTour({ locale, cms }: { locale: Locale; cms: LakeText }) {
  const [route, setRoute] = useState<LakeRoute>("tuul");
  const [motion, setMotion] = useState(false);
  useEffect(() => { setMotion(!window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  const tour = lakeTour[locale];
  const mn = locale === "mn";
  const stops = lakeStops(locale, route);
  const photo = placePhotos.tereljValley;

  return (
    <section id="khagiin-khar" className="lake-tour section" aria-labelledby="lake-title">
      <div className="wrap">
        <div className="lake-head">
          <h2 id="lake-title">{cms.lakeTitle}</h2>
          <div className="lake-switch" role="radiogroup" aria-label={cms.lakeLegend}>
            {(["tuul", "city"] as const).map((option) => (
              <button key={option} type="button" role="radio" aria-checked={route === option} onClick={() => setRoute(option)}>{tour[option]}</button>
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
              <span className="lake-pin__dot">{index === 4 ? "★" : index + 1}</span>
              <span className="lake-pin__label">{stops[index]}</span>
            </div>
          ))}
          <p className="lake-stage__note">{mn ? "Схем зураг · бодит нислэгийн зам биш" : "Schematic · not the actual flight path"}</p>
        </div>

          <aside className="lake-fare" aria-label={mn ? "Аяллын үнэ" : "Tour price"}>
            <p>{mn ? "8 хүний нийт үнэ" : "Total for 8 people"}</p>
            <strong>{lakeTourPrice.total.toLocaleString("en-US")} <small>{lakeTourPrice.currency}</small></strong>
            <p>{mn ? "8 хүнээр тооцвол нэг хүний" : "Per person in a group of 8"} <b>{lakeTourPrice.perPerson.toLocaleString("en-US", { minimumFractionDigits: 2 })} {lakeTourPrice.currency}</b></p>
            <Link className="btn" href={`/${locale}/quote?service=charter&tour=khagiin-khar&via=${route}`}>{cms.lakeCta}</Link>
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
