import { withSeo } from "@/lib/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ServiceRequestButton, ServiceRequestDialog } from "@/components/booking/ServiceRequest";
import { BarHeading, CtaBand, SIX_SERVICES, ServiceIcon } from "@/components/home/HomeSections";
import { getCharterServices } from "@/lib/charter-services-store";
import { getSiteText } from "@/lib/content";
import { homeCopy, servicesPageCopy } from "@/lib/home-copy";
import { isLocale, type Locale } from "@/lib/i18n";
import { mediaUrl, photoSrcSet } from "@/lib/media";
import { partners } from "@/lib/partners";
import type { CharterService } from "@/lib/charter-services";

// The services page of the December 2026 design ("Services"): the six services as photo cards whose "Discover More" opens the
// service's request pop-up, the additional services, medical and urgent transport with the two partner hospitals, the notice times,
// and the closing band. Service names, texts and photos come from the admin Services screen; the rest is lib/home-copy.ts.

async function baseMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const cms = await getSiteText(locale);
  return { title: cms.navServices, description: homeCopy[locale].servicesIntro };
}

export async function generateMetadata(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  return withSeo(locale, "/services", await baseMetadata(props));
}

/** The card's line under the text: how long (from the service's facts) and the price, or "On Request" for either. */
function meta(service: CharterService, locale: Locale) {
  const t = servicesPageCopy[locale];
  const fact = (pattern: RegExp) => service.facts.find((item) => pattern.test(item.label.en))?.value[locale];
  const price = fact(/price/i);
  return { time: fact(/time|duration/i) ?? t.onRequest, price: price && /\d/.test(price) ? price : t.priceOnRequest };
}

const clock = <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" strokeLinecap="round" /></svg>;

export default async function Services({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [cms, services] = await Promise.all([getSiteText(locale), getCharterServices()]);
  const t = servicesPageCopy[locale];
  const shown = SIX_SERVICES.flatMap((id) => services.filter((service) => service.id === id));
  const medical = services.find((service) => service.id === "air-ambulance");

  return (
    <div className="nd-page">
      <header className="fig-wrap nd-pagehead">
        <h1 className="nd-page-title">{cms.charterSectionTitle}</h1>
        <p className="nd-lede">{homeCopy[locale].servicesIntro}</p>
      </header>

      <section className="fig-wrap" aria-label={cms.navServices}>
        <ul className="nd-service-cards">
          {shown.map((service) => {
            const line = meta(service, locale);
            return (
              <li key={service.id} id={service.id} className="nd-service-card">
                <img src={mediaUrl(service.image)} srcSet={photoSrcSet(service.image)} sizes="(max-width: 760px) 92vw, 585px" alt={service.imageAlt[locale]}
                  loading="lazy" width="585" height="553" style={service.imagePosition ? { objectPosition: service.imagePosition } : undefined} />
                <div className="nd-service-card__body">
                  <h2>{service.title[locale]}</h2>
                  <p>{service.body[locale]}</p>
                  <p className="nd-service-card__meta">
                    <span>{clock}<span className="sr-only">{t.duration}: </span>{line.time}</span>
                    <span>{line.price}</span>
                  </p>
                  <ServiceRequestButton serviceId={service.id} className="nd-button nd-button--small">{t.discover}</ServiceRequestButton>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="fig-wrap nd-section" aria-labelledby="additional-title">
        <BarHeading id="additional-title">{t.additionalTitle}</BarHeading>
        <ul className="nd-tiles nd-tiles--two">
          {t.additional.map((item) => (
            <li key={item.id} className="nd-tile">
              <ServiceIcon id={item.id} />
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {medical && (
        <section className="fig-wrap nd-section" aria-labelledby="medical-title">
          <BarHeading id="medical-title">{t.medicalTitle}</BarHeading>
          <p className="nd-lede">{t.medicalIntro}</p>
          <ul className="nd-partners">
            {(["sos", "intermed"] as const).map((id) => (
              <li key={id} className="nd-partner">
                <span className="nd-partner__logo">{partners[id].logo && <img src={partners[id].logo} alt="" width="146" height="146" loading="lazy" />}</span>
                <div>
                  <h3>{partners[id].name}</h3>
                  <p>{t.partners[id]}</p>
                  <ServiceRequestButton serviceId="air-ambulance" className="nd-button nd-button--blue nd-button--small">{t.sendRequest}</ServiceRequestButton>
                </div>
              </li>
            ))}
          </ul>
          <div className="nd-notices">
            <p>{clock}<span>{t.airportNotice[0]}<strong>{t.airportNotice[1]}</strong>{t.airportNotice[2]}</span></p>
            <p>
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M7 18v-5a5 5 0 0 1 10 0v5M5 18h14M12 3v2M4.2 6.2l1.4 1.4M19.8 6.2l-1.4 1.4M2 12h2M20 12h2" /></svg>
              <span>{t.emergencyNotice[0]}<strong>{t.emergencyNotice[1]}</strong>{t.emergencyNotice[2]}</span>
            </p>
          </div>
        </section>
      )}

      <CtaBand locale={locale} cms={cms} />
      <ServiceRequestDialog locale={locale} replyTime={cms.quoteReplyTime} services={services} />
    </div>
  );
}
