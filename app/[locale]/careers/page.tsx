import { withSeo } from "@/lib/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CareerInterestForm from "@/components/CareerInterestForm";
import { getSiteText } from "@/lib/content";
import { isLocale } from "@/lib/i18n";

async function baseMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const cms = await getSiteText(locale);
  return { title: cms.navCareers, description: cms.careerIntro };
}
export default async function Careers({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound(); const cms = await getSiteText(locale);
  const enabled = Boolean(process.env.DATABASE_URL) && (process.env.NODE_ENV !== "production" || Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY));
  return <><header className="pagehead experience-head"><div className="wrap"><p className="eyebrow">{cms.careerKicker}</p><h1>{cms.careerTitle}</h1><p className="lede">{cms.careerIntro}</p></div></header>
    <section className="section"><div className="wrap careers-layout"><div className="career-intro"><img src="/img/ajet/ec145-rooftop.webp" alt={locale === "mn" ? "Дээврийн талбайд зогссон A-JET EC145" : "The A-JET EC145 on a rooftop helipad"} width="1200" height="675" /><h2>{cms.careerOpenPositions}</h2><p className="lede">{cms.careerNoPositions}</p></div><CareerInterestForm locale={locale} enabled={enabled} /></div></section></>;
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale } = await props.params;
  return withSeo(locale, "/careers", await baseMetadata(props));
}
