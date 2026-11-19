import SlotImage from "@/components/SlotImage";
import { withSeo } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AirportExpress from "@/components/AirportExpress";
import { pickText } from "@/lib/cms-fields";
import { getMediaSlots, getSiteText } from "@/lib/content";
import { getLandingSites } from "@/lib/routes";
import { isLocale } from "@/lib/i18n";

async function baseMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const cms = await getSiteText(locale);
  return { title: cms.expressName, description: cms.expressIntro };
}
export default async function AirportExpressPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound(); const [cms, slots, sites] = await Promise.all([getSiteText(locale), getMediaSlots(), getLandingSites()]);
  return <><header className="pagehead experience-head"><div className="wrap"><p className="eyebrow">{cms.expressName}</p><h1>{cms.expressTitle}</h1><p className="lede">{cms.expressIntro}</p></div></header>
    <section className="section"><div className="wrap express-layout"><div className="experience-image"><SlotImage slots={slots} slot="express-hero" locale={locale} width="1600" height="900" /><span>{cms.expressDirections}</span></div><AirportExpress sites={sites} locale={locale} cms={pickText(cms, ["expressRequest", "expressPickup", "expressFlightNote"])} /></div>
      <div className="wrap about__links"><Link className="link-arrow" href={`/${locale}/lounges`}>{cms.navLounges}</Link><Link className="link-arrow" href={`/${locale}/helipads`}>{cms.navHelipads}</Link></div></section></>;
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale } = await props.params;
  return withSeo(locale, "/airport-express", await baseMetadata(props));
}
