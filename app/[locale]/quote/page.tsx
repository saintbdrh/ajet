import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { lakeEnquiry } from "@/lib/lake-tour";
import { plannerEnquiry } from "@/lib/planner";
import { isServiceId } from "@/lib/journey";
import QuoteForm from "@/components/QuoteForm";
import { expressItinerary, expressSites, experienceCopy } from "@/lib/experiences";
import { getDestinations, getFleet, getSiteText } from "@/lib/content";
import { isLocale, t } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: isLocale(locale) ? (await getSiteText(locale)).quoteTitle : "" };
}

export default async function Quote({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [cms, dest, fleet] = await Promise.all([getSiteText(locale), getDestinations(), getFleet()]);
  const d = t(locale);
  const query = await searchParams;
  const route = query.service === "airport-express" ? expressItinerary(locale, typeof query.site === "string" ? query.site : "", typeof query.direction === "string" ? query.direction : "") : undefined;
  const plannedRoute = query.service === "charter" ? plannerEnquiry(query, locale, fleet.filter((a) => !a.placeholder)) : undefined;
  const lake = query.tour === "khagiin-khar" && query.service === "charter" ? lakeEnquiry(locale, query.via) : undefined;
  const requestedDestination = typeof query.destination === "string"
    ? query.destination.replace(/[\u0000-\u001f]/g, "").trim()
    : "";
  const destinationRoute = requestedDestination.length >= 2 && requestedDestination.length <= 120
    ? { from: "", to: requestedDestination }
    : undefined;
  const initialService = isServiceId(query.service) ? query.service : "charter";
  const initialExtras = query.extras === "transfers" ? ["transfers" as const] : [];
  const phone = cms.contactPhone.trim();
  const showPhone = !!phone && !phone.includes("[");

  return (
    <>
      <header className="pagehead pagehead--quote" id="estimate">
        <div className="wrap">
          <p className="eyebrow">{cms.ctaKicker}</p>
          <h1>{cms.quoteTitle}</h1>
          <p className="lede">{cms.ctaSub}</p>
        </div>
      </header>

      <section className="section">
        <div className="wrap quote__grid">
          <aside className="quote__aside">
            <img className="quote-portrait" src="/img/ajet/ec145-cabin.webp" alt={locale === "mn" ? "A-JET EC145-ийн бүхээг" : "Inside the A-JET EC145"} width="1333" height="1030" />
            <p className="eyebrow">{cms.requestsTitle}</p>
            <p className="lede">{cms.requestsBody}</p>
            <ul className="quote__points">
              {d.safety.points.slice(0, 4).map((point) => <li key={point}><span aria-hidden="true">✓</span>{point}</li>)}
            </ul>
            {showPhone && phone && (
              <p className="quote__phone">
                <span>{cms.heroPhone}</span>
                <a href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</a>
              </p>
            )}
          </aside>

          <div className="quote__form">
            <QuoteForm
              initialService={initialService}
              initialExtras={initialExtras}
              d={d.form}
              serviceNames={{ charter: cms.serviceCharterName, catering: cms.serviceCateringName, photography: cms.servicePhotographyName }}
              locale={locale}
              initialRoute={route ? { ...route, notes: experienceCopy[locale].expressName } : lake ?? plannedRoute ?? destinationRoute}
              places={[...new Set([...dest.map((p) => p.name[locale]), experienceCopy[locale].airport, ...expressSites.map((p) => p[locale])])]}
              aircraft={fleet.filter((item) => !item.placeholder).map((item) => item.name)}
            />
            <p className="note note--block">{d.foot.note}</p>
          </div>
        </div>
      </section>
    </>
  );
}
