import { withSeo } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ServiceCollection from "@/components/ServiceCollection";
import GroundCare from "@/components/GroundCare";
import { getMediaSlots, getSiteText } from "@/lib/content";
import { isLocale } from "@/lib/i18n";
import { getHiddenItems, getLayoutOrders } from "@/lib/layout";

async function baseMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const cms = await getSiteText(locale);
  return { title: cms.servicesPageTitle, description: cms.servicesPageIntro };
}
export default async function Services({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound(); const cms = await getSiteText(locale);
  const [orders, slots, hidden] = await Promise.all([getLayoutOrders(), getMediaSlots(), getHiddenItems()]);
  return <div className="services-page"><header className="pagehead"><div className="wrap"><p className="eyebrow">{cms.servicesPageKicker}</p><h1>{cms.servicesPageTitle}</h1><p className="lede">{cms.servicesPageIntro}</p></div></header>
    <section className="section"><div className="wrap"><ServiceCollection locale={locale} cms={cms} detailed order={orders["services.cards"]} hidden={hidden["services.cards"]} slots={slots} /></div></section>
    <GroundCare locale={locale} cms={cms} />
    <nav className="wrap about__links" aria-label={cms.navServices}>
      <Link className="link-arrow" href={`/${locale}/airport-express`}>{cms.navAirportExpress}</Link>
      <Link className="link-arrow" href={`/${locale}/lounges`}>{cms.navLounges}</Link>
      <Link className="link-arrow" href={`/${locale}/helipads`}>{cms.navHelipads}</Link>
    </nav>
    <section className="section services-rental" aria-labelledby="rental-title"><div className="wrap">
      <article className="fig-card fig-card--wide"><h3 id="rental-title">{cms.servicesRentalTitle}</h3><p>{cms.servicesRentalBody}</p>
        <Link className="link-arrow" href={`/${locale}/quote?service=vehicle`}>{cms.servicesRentalButton}</Link></article>
    </div></section>
    <section className="cta cta--compact"><div className="wrap"><h2>{cms.pricingTitle}</h2><Link className="btn" href={`/${locale}/quote`}>{cms.servicesCtaButton}</Link></div></section>
  </div>;
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale } = await props.params;
  return withSeo(locale, "/services", await baseMetadata(props));
}
