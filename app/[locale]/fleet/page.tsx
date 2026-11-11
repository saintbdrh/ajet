import { withSeo } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AircraftGallery from "@/components/AircraftGallery";
import PassengerGuide from "@/components/PassengerGuide";
import CabinExperience from "@/components/CabinExperience";
import AircraftPortrait from "@/components/AircraftPortrait";
import Reveal from "@/components/Reveal";
import Value from "@/components/Value";
import { pickText } from "@/lib/cms-fields";
import { getFleet, getSiteText, mediaUrl } from "@/lib/content";
import { isLocale, t } from "@/lib/i18n";

const cabinTextKeys = [
  "cabinKicker", "cabinTitle", "cabinIntro", "cabinNote", "cabinViewButton", "cabinExteriorButton", "cabinStudioLink",
  "cabinCare1Title", "cabinCare1Body", "cabinCare2Title", "cabinCare2Body", "cabinCare3Title", "cabinCare3Body",
] as const;

async function baseMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: isLocale(locale) ? (await getSiteText(locale)).fleetTitle : "" };
}

export default async function Fleet({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [cms, fleet] = await Promise.all([getSiteText(locale), getFleet()]);
  const d = t(locale);

  return (
    <>
      <header className="pagehead">
        <div className="wrap">
          <p className="eyebrow">{cms.fleetKicker}</p>
          <h1>{cms.fleetTitle}</h1>
          <p className="lede">{cms.fleetIntro}</p>
        </div>
      </header>

      <CabinExperience locale={locale} cms={pickText(cms, cabinTextKeys)} />

      <section className="section section--tight">
        <div className="wrap">
          <Reveal direction="image"><AircraftPortrait locale={locale} /></Reveal>
        </div>
      </section>

      <section className="section section--alt">
        <div className="wrap">
          {fleet.length === 0 && <p className="empty">{cms.fleetEmpty}</p>}
          <div className="fleetlist fleetlist--detail">
            {fleet.filter((aircraft) => !aircraft.placeholder).map((aircraft, index) => {
              const specs: [string, string][] = [];
              if (aircraft.specificationsVerified && aircraft.seats) specs.push([d.fleet.seats, String(aircraft.seats)]);
              if (aircraft.specificationsVerified && aircraft.rangeKm) specs.push([d.fleet.range, `${aircraft.rangeKm} km`]);
              if (aircraft.specificationsVerified && aircraft.cruiseKmh) specs.push([d.fleet.speed, `${aircraft.cruiseKmh} km/h`]);
              if (aircraft.specificationsVerified && aircraft.payloadKg) specs.push([d.fleet.payload, `${aircraft.payloadKg} kg`]);
              return (
                <article className="acft acft--wide" key={aircraft.id}>
                  <div className="acft__media">
                    {aircraft.imageKey ? (
                      <img
                        src={mediaUrl(aircraft.imageKey)}
                        alt={aircraft.alt[locale]}
                        loading="lazy"
                        style={{ objectPosition: `${aircraft.focalX}% ${aircraft.focalY}%` }}
                      />
                    ) : (
                      <div className="acft__plate">
                        <span className="acft__plate-mark" aria-hidden="true" />
                        <span>{cms.fleetNoPhoto}</span>
                      </div>
                    )}
                  </div>
                  <div className="acft__body">
                    <span className="acft__index">{String(index + 1).padStart(2, "0")}</span>
                    <h2>{aircraft.name}</h2>
                    {aircraft.desc?.[locale] && <p className="lede">{aircraft.desc[locale]}</p>}
                    {specs.length > 0 && (
                      <dl className="spec">
                        {specs.map(([key, value]) => <div className="spec__row" key={key}><dt>{key}</dt><dd>{value}</dd></div>)}
                      </dl>
                    )}
                    {aircraft.placeholder && <p className="note">{d.sample}</p>}
                    {!aircraft.placeholder && !aircraft.specificationsVerified && <p className="note">{d.fleet.specificationsPending}</p>}
                    {aircraft.specificationsVerified && aircraft.specificationSource && (
                      <p className="note">
                        <a href={aircraft.specificationSource} target="_blank" rel="noreferrer">{d.fleet.verified}</a>
                      </p>
                    )}
                    <Link href={`/${locale}/quote`} className="btn">{cms.fleetBookButton}</Link>
                  </div>
                </article>
              );
            })}
          </div>


        </div>
      </section>

      <AircraftGallery locale={locale} cms={pickText(cms, ["fleetGalleryKicker", "fleetGalleryTitle", "fleetGalleryHint"])} />
      <PassengerGuide locale={locale} cms={cms} />
      <section className="cta cta--compact">
        <div className="wrap">
          <h2>{cms.ctaTitle}</h2>
          <p className="lede">{cms.ctaSub}</p>
          <Link href={`/${locale}/quote`} className="btn">{cms.ctaButton}</Link>
        </div>
      </section>
    </>
  );
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale } = await props.params;
  return withSeo(locale, "/fleet", await baseMetadata(props));
}
