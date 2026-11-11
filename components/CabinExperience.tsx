"use client";
import { useState } from "react";
import type { SiteText } from "@/lib/cms-fields";
import type { Locale } from "@/lib/i18n";
import { journeyCopy } from "@/lib/journey";

export type CabinText = Pick<SiteText, "cabinKicker" | "cabinTitle" | "cabinIntro" | "cabinNote" | "cabinViewButton" | "cabinExteriorButton" | "cabinStudioLink" | "cabinCare1Title" | "cabinCare1Body" | "cabinCare2Title" | "cabinCare2Body" | "cabinCare3Title" | "cabinCare3Body">;

export default function CabinExperience({ locale, cms }: { locale: Locale; cms: CabinText }) {
  const d = journeyCopy[locale]; const [exterior, setExterior] = useState(false);
  const care = [{ title: cms.cabinCare1Title, body: cms.cabinCare1Body }, { title: cms.cabinCare2Title, body: cms.cabinCare2Body }, { title: cms.cabinCare3Title, body: cms.cabinCare3Body }];
  return <section className="section cabin-experience" aria-labelledby="cabin-title"><div className="wrap cabin-experience__grid">
    <div><div className="cabin-experience__image"><img src={`/img/ajet/${exterior ? "ec145-rooftop" : "ec145-cabin"}.webp`} alt={exterior ? d.exteriorAlt : d.cabinAlt} width={exterior ? 1600 : 1333} height={exterior ? 1066 : 1031} loading="lazy" /></div><div className="cabin-experience__views" role="group" aria-label={locale === "mn" ? "Нисдэг тэрэгний зураг" : "Aircraft photographs"}><button type="button" aria-pressed={!exterior} onClick={() => setExterior(false)}>{cms.cabinViewButton}</button><button type="button" aria-pressed={exterior} onClick={() => setExterior(true)}>{cms.cabinExteriorButton}</button><a href="#aircraft-viewer">{cms.cabinStudioLink}</a></div></div>
    <div className="cabin-experience__copy"><p className="eyebrow">{cms.cabinKicker}</p><h2 id="cabin-title">{cms.cabinTitle}</h2><p className="lede">{cms.cabinIntro}</p><dl className="cabin-experience__facts"><div><dt>{d.seats}</dt><dd>{d.seatsLabel}</dd></div><div><dt>{d.engines}</dt><dd>{d.enginesLabel}</dd></div></dl><p className="note">{cms.cabinNote}</p><ul>{care.map((care) => <li key={care.title}><h3>{care.title}</h3><p>{care.body}</p></li>)}</ul></div>
  </div></section>;
}
