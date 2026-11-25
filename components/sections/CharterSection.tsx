import Link from "next/link";
import MediaView from "@/components/MediaView";
import { charterSectionText, charterServices, requestHref } from "@/lib/charter-services";
import type { Locale } from "@/lib/i18n";


// Section "Charter Services" of the one-page site, in the Figma section style: a title, then one large photo tile per service (title on the photo, one short line, one button) (own anchor: #airport-express, #scenic-tour, ...), each with one short line and one button. The airport
// express button opens its page, which has the route picker; every other button opens the existing request form.
export default function CharterSection({ locale }: { locale: Locale }) {
  const t = charterSectionText[locale];
  // The same word on every card, so the six buttons read and line up as one set.
  const requestLabel = locale === "mn" ? "Хүсэлт илгээх" : "Request";
  return (
    <section id="charter" className="fig-section onepage-section" aria-labelledby="charter-title">
      <div className="fig-wrap">
        <h2 id="charter-title" className="fig-title">{t.title}</h2>
        <p className="fig-lede fig-lede--wide">{t.intro}</p>
        <div className="charter-grid3">
          {charterServices.map((service) => {
            // One short line per card: the price and time, or the places it covers. The full route picker is on the airport express page.
            const line = [
              ...service.facts.filter((fact) => fact.label.en !== "Route" && fact.label.en !== "Price").map((fact) => fact.value[locale]),
              ...(service.id === "airport-express" ? [] : (service.groups ?? []).flatMap((group) => group.items.map((item) => item[locale]))),
            ].join(" · ");
            const href = service.id === "airport-express" ? `/${locale}/airport-express` : requestHref(locale, service.request);
            return (
              <article className="charter-tile" id={service.id} key={service.id} aria-labelledby={`${service.id}-title`}>
                {/* A video tile plays muted on a loop (paused for reduced motion); its photo is the poster. */}
                <MediaView className="charter-tile__image" src={service.video ?? service.image} video={!!service.video} poster={service.video ? service.image : undefined}
                  alt={service.imageAlt[locale]} style={service.imagePosition ? { objectPosition: service.imagePosition } : undefined} />
                <div className="charter-tile__body">
                  <h3 id={`${service.id}-title`}>{service.title[locale]}</h3>
                  {/* Rises over the photo when the pointer is on the card or it has keyboard focus; always shown on touch screens. */}
                  <div className="photo-reveal">
                    <p>{service.tagline[locale]}</p>
                    {line && <p className="charter-tile__line">{line}</p>}
                  </div>
                  <Link className="fig-button fig-button--outline" href={href}>{requestLabel}</Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
