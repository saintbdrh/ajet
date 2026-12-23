import { withSeo } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Reveal from "@/components/Reveal";
import { getSiteText } from "@/lib/content";
import { isLocale } from "@/lib/i18n";
import { getLandingSites } from "@/lib/routes";
import RollLabel from "@/components/RollLabel";
import { loc } from "@/lib/zh";

async function baseMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: isLocale(locale) ? (await getSiteText(locale)).padsTitle : "" };
}

export default async function Helipads({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  // The landing sites are the ones on the admin Routes screen (the same list as the airport flight's city side), so a name is written
  // once. The page showed placeholder cards ([BASE NAME], [COORDINATES]) until December 2026.
  const [cms, sites] = await Promise.all([getSiteText(locale), getLandingSites()]);

  return (
    <>
      <header className="pagehead">
        <div className="wrap">
          <p className="eyebrow">{cms.padsKicker}</p>
          <h1>{cms.padsTitle}</h1>
          <p className="lede">{cms.padsIntro}</p>
        </div>
      </header>

      <section className="section">
        <div className="wrap">
          <div className="padlist padlist--full">
            {sites.map((site, index) => (
              <article className="pad pad--full rv" key={site.id}>
                <span className="pad__index">{String(index + 1).padStart(2, "0")}</span>
                <h2>{loc(site, locale)}</h2>
              </article>
            ))}
          </div>
          <p className="note note--block">{cms.padsNote}</p>
        </div>
      </section>

      <section className="section section--alt">
        <div className="wrap narrow">
          <Reveal>
            <p className="eyebrow">{cms.destKicker}</p>
            <h2>{cms.destTitle}</h2>
            <p className="lede">{cms.destIntro}</p>
            <Link href={`/${locale}/estimate#khagiin-khar`} className="link-arrow">{cms.moreLink}</Link>
          </Reveal>
        </div>
      </section>

      <section className="cta cta--compact">
        <div className="wrap">
          <h2>{cms.ctaTitle}</h2>
          <Link href={`/${locale}/quote`} className="btn"><RollLabel>{cms.ctaButton}</RollLabel></Link>
        </div>
      </section>
    </>
  );
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale } = await props.params;
  return withSeo(locale, "/helipads", await baseMetadata(props));
}
