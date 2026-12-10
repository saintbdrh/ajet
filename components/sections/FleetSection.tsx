import Link from "next/link";
import AircraftGallery from "@/components/AircraftGallery";
import PassengerGuide from "@/components/PassengerGuide";
import { pickText } from "@/lib/cms-fields";
import { getFleet, getMediaSlots, getSiteText, mediaUrl } from "@/lib/content";
import { fleetGallerySlots, photoProps } from "@/lib/photos";
import { t, type Locale } from "@/lib/i18n";
import RollLabel from "@/components/RollLabel";

// The fleet content (portrait, both aircraft with their specifications, gallery, passenger guide), used by the Fleet page and
// by the Fleet section of the home page, so the two can never drift apart.
export default async function FleetSection({ locale }: { locale: Locale }) {
  const [cms, fleet, slots] = await Promise.all([getSiteText(locale), getFleet(), getMediaSlots()]);
  const d = t(locale);
  return (
    <>
      <section className="section section--tight">
        <div className="wrap">
          {/* A photograph of the aircraft (the interactive 3D model was removed from this page). */}
          <img className="fleet-photo" src="/img/ajet/ec145-forest-pad-side.webp" alt={locale === "mn" ? "Ойн дундах буух талбайд зогсож буй A-JET EC145 (JU5598)" : "The A-JET EC145 (JU5598) on a helipad among the forest"} width="1344" height="576" loading="lazy" />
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
                    <Link href={`/${locale}/quote`} className="btn"><RollLabel>{cms.fleetBookButton}</RollLabel></Link>
                  </div>
                </article>
              );
            })}
          </div>


        </div>
      </section>

      <AircraftGallery photos={fleetGallerySlots.map((key) => photoProps(slots, key, locale))} locale={locale} cms={pickText(cms, ["fleetGalleryKicker", "fleetGalleryTitle", "fleetGalleryHint"])} />
      <PassengerGuide locale={locale} cms={cms} />
      <section className="cta cta--compact">
        <div className="wrap">
          <h2>{cms.ctaTitle}</h2>
          <Link href={`/${locale}/quote`} className="btn"><RollLabel>{cms.ctaButton}</RollLabel></Link>
        </div>
      </section>
    </>
  );
}
