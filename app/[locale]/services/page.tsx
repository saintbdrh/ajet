import { withSeo } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ServiceCollection from "@/components/ServiceCollection";
import GroundCare from "@/components/GroundCare";
import { getSiteText } from "@/lib/content";
import { serviceCards } from "@/lib/service-text";
import { isLocale } from "@/lib/i18n";

async function baseMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const cms = await getSiteText(locale);
  return { title: cms.servicesPageTitle, description: cms.servicesPageIntro };
}
export default async function Services({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound(); const cms = await getSiteText(locale);
  const missions = [{ title: cms.mission1Title, body: cms.mission1Body }, { title: cms.mission2Title, body: cms.mission2Body }, { title: cms.mission3Title, body: cms.mission3Body }];
  return <><header className="pagehead"><div className="wrap"><p className="eyebrow">{cms.servicesPageKicker}</p><h1>{cms.servicesPageTitle}</h1><p className="lede">{cms.servicesPageIntro}</p><nav className="service-jumps" aria-label={locale === "mn" ? "Үйлчилгээний төрлүүд" : "Service types"}>{serviceCards(locale, cms).map((service) => <a key={service.id} href={`#${service.id}`}>{service.name}<span aria-hidden="true">↓</span></a>)}</nav></div></header>
    <section className="section"><div className="wrap"><ServiceCollection locale={locale} cms={cms} detailed /></div></section>
    <GroundCare locale={locale} cms={cms} />
    <div className="wrap"><Link className="link-arrow" href={`/${locale}/services/transfers`}>{cms.servicesTransfersLink}</Link></div>
    <section className="section journey-missions"><div className="wrap"><h2>{cms.missionsTitle}</h2><div>{missions.map((mission) => <article key={mission.title}><h3>{mission.title}</h3><p>{mission.body}</p></article>)}</div></div></section>
    <section className="cta cta--compact"><div className="wrap"><p className="eyebrow">{cms.requestsTitle}</p><h2>{cms.pricingTitle}</h2><p className="lede">{cms.pricingBody}</p><Link className="btn" href={`/${locale}/quote`}>{cms.servicesCtaButton}</Link><p className="note note--block">{cms.requestsBody}</p></div></section>
  </>;
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale } = await props.params;
  return withSeo(locale, "/services", await baseMetadata(props));
}
