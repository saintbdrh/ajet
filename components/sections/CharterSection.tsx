import { ServiceRequestButton } from "@/components/booking/ServiceRequest";
import MediaView from "@/components/MediaView";
import TileSlideshow from "@/components/sections/TileSlideshow";
import { charterSectionText, charterServices } from "@/lib/charter-services";
import type { Locale } from "@/lib/i18n";


// Section "Services" of the one-page site: six photo tiles that show only the service name. On hover or keyboard focus the name lifts
// and the details rise into the card: what the service is, its key facts (time, places) and the button. Touch screens show them always.
// Each tile keeps its anchor (#airport-express, #scenic-tour, ...). Every button opens that service's own request form in a pop-up
// (components/booking/ServiceRequest), which asks only what the service needs.
export default function CharterSection({ locale }: { locale: Locale }) {
  const t = charterSectionText[locale];
  // The same word on every card, so the six buttons read and line up as one set.
  const requestLabel = locale === "mn" ? "Хүсэлт илгээх" : "Request";
  return (
    <section id="charter" className="fig-section onepage-section" aria-labelledby="charter-title">
      <div className="fig-wrap">
        {/* No visible heading (the menu already names the section); screen readers still get one. */}
        <h2 id="charter-title" className="sr-only">{t.title}</h2>
        <div className="charter-grid3">
          {charterServices.map((service, index) => {
            // Key facts in one line: the time, or the places it covers. The full route picker is on the airport express page.
            const line = [
              ...service.facts.filter((fact) => fact.label.en !== "Route" && fact.label.en !== "Price").map((fact) => fact.value[locale]),
              ...(service.id === "airport-express" ? [] : (service.groups ?? []).flatMap((group) => group.items.map((item) => item[locale]))),
            ].join(" · ");
            return (
              <article className="charter-tile" id={service.id} key={service.id} aria-labelledby={`${service.id}-title`}>
                {/* A video tile plays muted on a loop (paused for reduced motion); its photo is the poster. A tile with more photos
                    cross-fades through them on its own, each card starting a little after the one before. */}
                {!service.video && service.gallery?.length
                  ? <TileSlideshow className="charter-tile__image" images={[service.image, ...service.gallery]} alt={service.imageAlt[locale]} delayMs={index * 900}
                      style={service.imagePosition ? { objectPosition: service.imagePosition } : undefined} />
                  : <MediaView className="charter-tile__image" src={service.video ?? service.image} video={!!service.video} poster={service.video ? service.image : undefined}
                      alt={service.imageAlt[locale]} style={service.imagePosition ? { objectPosition: service.imagePosition } : undefined} />}
                <div className="charter-tile__body">
                  <h3 id={`${service.id}-title`}>{service.title[locale]}</h3>
                  <div className="photo-reveal">
                    <p>{service.body[locale]}</p>
                    {line && <p className="charter-tile__line">{line}</p>}
                    <ServiceRequestButton serviceId={service.id} className="fig-button fig-button--outline">{requestLabel}</ServiceRequestButton>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
