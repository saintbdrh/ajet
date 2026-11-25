import { withSeo } from "@/lib/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CareersBody from "@/components/sections/CareersBody";
import { getSiteText } from "@/lib/content";
import { isLocale } from "@/lib/i18n";

async function baseMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const cms = await getSiteText(locale);
  return { title: cms.navCareers, description: cms.careerIntro };
}
export default async function Careers({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ job?: string }> }) {
  const [{ locale }, { job: wantedJob }] = await Promise.all([params, searchParams]); if (!isLocale(locale)) notFound(); const cms = await getSiteText(locale);
  return <><header className="pagehead experience-head"><div className="wrap"><p className="eyebrow">{cms.careerKicker}</p><h1>{cms.careerTitle}</h1><p className="lede">{cms.careerIntro}</p></div></header>
    <CareersBody locale={locale} wantedJob={wantedJob} base={`/${locale}/careers`} /></>;
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale } = await props.params;
  return withSeo(locale, "/careers", await baseMetadata(props));
}
