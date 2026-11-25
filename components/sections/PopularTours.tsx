import Link from "next/link";
import { charterServices, requestHref } from "@/lib/charter-services";
import { getSiteText } from "@/lib/content";
import type { Locale } from "@/lib/i18n";
import { tourPrice, tourStops, tourVariants } from "@/lib/route-data";
import { getLakeTour } from "@/lib/routes";

const text = {
  mn: { kicker: "Онцлох аялал", title: "Алдартай аяллууд", intro: "Хамгийн их сонгогддог нислэгүүд. Дэлгэрэнгүйг доорх үйлчилгээнээс харна уу.",
    lake: "Хагийн Хар нуур руу нисдэг тэргээр", total: "8 хүний нийт үнэ", perPerson: "8 хүний бүлэгт нэг хүнд", view: "Дэлгэрэнгүй", request: "Хүсэлт илгээх",
    lakeAlt: "Хагийн Хар нуур", route: "Чиглэл" },
  en: { kicker: "Featured", title: "Popular tours", intro: "The flights people choose most. See the details under Charter Services below.",
    lake: "Khagiin Khar Lake helicopter tour", total: "Total for 8 people", perPerson: "Per person in a group of 8", view: "Details", request: "Request this tour",
    lakeAlt: "Khagiin Khar Lake", route: "Route" },
} as const;

const money = (value: number, currency: string, locale: Locale) =>
  `${value.toLocaleString(locale === "mn" ? "mn-MN" : "en-US", { minimumFractionDigits: value % 1 ? 2 : 0, maximumFractionDigits: 2 })} ${currency}`;

// "Popular tours" on the home page: the Khagiin Khar Lake tour first (its price and notice come from the published tour), then the
// scenic tour and the airport express. Photo cards instead of a map: the interactive route picker stays under Charter Services.
export default async function PopularTours({ locale }: { locale: Locale }) {
  const [cms, tour] = await Promise.all([getSiteText(locale), getLakeTour()]);
  const t = text[locale];
  const price = tourPrice(tour);
  const variant = tourVariants(tour)[0] ?? null;
  const stops = tourStops(tour, locale, variant);
  const scenic = charterServices.find((service) => service.id === "scenic-tour")!;
  const express = charterServices.find((service) => service.id === "airport-express")!;
  return (
    <section id="tours" className="onepage-section" aria-labelledby="tours-title">
      <header className="pagehead pagehead--section">
        <div className="wrap">
          <p className="eyebrow">{t.kicker}</p>
          <h2 id="tours-title">{t.title}</h2>
          <p className="lede">{t.intro}</p>
        </div>
      </header>
      <div className="wrap tour-cards">
        <article className="tour-card tour-card--lead">
          <img className="tour-card__image" src="/img/lake.jpg" alt={t.lakeAlt} width="1600" height="1000" loading="lazy" />
          <div className="tour-card__body">
            <h3>{t.lake}</h3>
            {stops.length > 0 && <p className="tour-card__route"><span>{t.route}</span> {stops.join(" → ")}</p>}
            {price && (
              <dl className="charter-facts">
                <div><dt>{t.total}</dt><dd>{money(price.total, price.currency, locale)}</dd></div>
                <div><dt>{t.perPerson}</dt><dd>{money(price.perPerson, price.currency, locale)}</dd></div>
              </dl>
            )}
            <p className="note">{cms.lakeNotice}</p>
            <Link className="fig-button fig-button--light" href={`/${locale}/quote?service=charter&tour=${tour.id}${variant ? `&via=${encodeURIComponent(variant)}` : ""}`}>{t.request}</Link>
          </div>
        </article>
        {[scenic, express].map((service) => (
          <article className="tour-card" key={service.id}>
            <img className="tour-card__image" src={service.image} alt={service.imageAlt[locale]} width="1200" height="800" loading="lazy" />
            <div className="tour-card__body">
              <h3>{service.title[locale]}</h3>
              {service.facts.length > 0 && (
                <dl className="charter-facts">
                  {service.facts.filter((fact) => fact.label.en !== "Route").map((fact) => <div key={fact.label.en}><dt>{fact.label[locale]}</dt><dd>{fact.value[locale]}</dd></div>)}
                </dl>
              )}
              <Link className="fig-button fig-button--outline" href={service.id === "airport-express" ? "#airport-express" : "#scenic-tour"}>{t.view}</Link>
              {service.id === "scenic-tour" && <Link className="fig-button fig-button--light" href={requestHref(locale, service.request)}>{t.request}</Link>}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
