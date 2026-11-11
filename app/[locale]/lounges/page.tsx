import { withSeo } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSiteText } from "@/lib/content";
import { experienceCopy } from "@/lib/experiences";
import { isLocale } from "@/lib/i18n";

async function baseMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const cms = await getSiteText(locale);
  return { title: cms.navLounges, description: cms.loungeIntro };
}
export default async function Lounges({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound(); const d = experienceCopy[locale]; const cms = await getSiteText(locale);
  const captions = [cms.loungeImage1, cms.loungeImage2, cms.loungeImage3];
  return <><header className="pagehead experience-head"><div className="wrap"><p className="eyebrow">{cms.loungeKicker}</p><h1>{cms.loungeTitle}</h1><p className="lede">{cms.loungeIntro}</p><span className="coming-soon">{cms.loungeStatus}</span></div></header>
    <section className="section lounge-gallery"><div className="wrap"><div className="lounge-gallery__grid">{["lounge-concept.webp", "cabin-concept.webp", "comfort-concept.webp"].map((file, index) => <figure key={file}><img src={`/img/brand/${file}`} alt={captions[index]} loading={index === 0 ? "eager" : "lazy"} /><figcaption><span>{captions[index]}</span><small>{d.concept}</small></figcaption></figure>)}</div><p className="note note--block">{cms.loungeNote}</p><Link href={`/${locale}/quote`} className="link-arrow">{cms.loungeLink}</Link></div></section></>;
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale } = await props.params;
  return withSeo(locale, "/lounges", await baseMetadata(props));
}
