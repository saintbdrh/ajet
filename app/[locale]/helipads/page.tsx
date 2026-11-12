import { withSeo } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Reveal from "@/components/Reveal";
import Value from "@/components/Value";
import { getSiteText } from "@/lib/content";
import { isLocale, t } from "@/lib/i18n";

async function baseMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: isLocale(locale) ? (await getSiteText(locale)).padsTitle : "" };
}

export default async function Helipads({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const cms = await getSiteText(locale);
  const d = t(locale);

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
            {d.pads.items.map((pad, index) => (
              <article className="pad pad--full rv" key={pad.name}>
                <span className="pad__index">{String(index + 1).padStart(2, "0")}</span>
                <span className="pad__role">{pad.role}</span>
                <h2>{pad.name}</h2>
                <p>{pad.body}</p>
                <span className="pad__coords"><Value>{pad.coords}</Value></span>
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
            <Link href={`/${locale}/estimate#tours`} className="link-arrow">{cms.moreLink}</Link>
          </Reveal>
        </div>
      </section>

      <section className="cta cta--compact">
        <div className="wrap">
          <h2>{cms.ctaTitle}</h2>
          <p className="lede">{cms.ctaSub}</p>
          <Link href={`/${locale}/quote`} className="btn">{cms.ctaButton}</Link>
        </div>
      </section>
    </>
  );
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale } = await props.params;
  return withSeo(locale, "/helipads", await baseMetadata(props));
}
