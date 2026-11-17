import { withSeo } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Reveal from "@/components/Reveal";
import Value from "@/components/Value";
import { getMediaSlots, getSiteText, mediaUrl } from "@/lib/content";
import { isLocale, t } from "@/lib/i18n";

async function baseMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: isLocale(locale) ? (await getSiteText(locale)).aboutTitle : "" };
}

export default async function About({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [cms, slots] = await Promise.all([getSiteText(locale), getMediaSlots()]);
  const d = t(locale);
  const slot = (key: string) => slots.find((item) => item.key === key)!;

  return (
    <>
      <header className="pagehead">
        <div className="wrap">
          <p className="eyebrow">{cms.aboutKicker}</p>
          <h1>{cms.aboutTitle}</h1>
          <p className="lede">{cms.aboutIntro}</p>
        </div>
      </header>

      <section className="section">
        <div className="wrap about__grid about__grid--page">
          <Reveal direction="image">
            <div className="about__media">
              <img
                src={mediaUrl(slot("corporate").imageKey)}
                alt={slot("corporate").alt[locale]}
                loading="lazy"
                style={{ objectPosition: `${slot("corporate").focalX}% ${slot("corporate").focalY}%` }}
              />
            </div>
          </Reveal>
          <Reveal direction="right">
            <div className="about__copy">
              <p>{cms.aboutBody}</p>
              <dl className="about__facts">
                {d.about.facts.filter(([value]) => !value.includes("[")).map(([value, label]) => (
                  <div key={label}><dt><Value locale={locale}>{value}</Value></dt><dd>{label}</dd></div>
                ))}
              </dl>
              <div className="about__links">
                <Link href={`/${locale}/fleet`} className="link-arrow">{cms.navFleet}</Link>
                <Link href={`/${locale}/helipads`} className="link-arrow">{cms.navHelipads}</Link>
                <Link href={`/${locale}/safety`} className="link-arrow">{cms.navSafety}</Link>
                <Link href={`/${locale}/careers`} className="link-arrow">{cms.navCareers}</Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {d.pads.items.some((pad) => !pad.name.includes("[")) && <section className="section section--alt">
        <div className="wrap">
          <div className="section__head">
            <Reveal direction="left">
              <p className="eyebrow">{cms.padsKicker}</p>
              <h2>{cms.padsTitle}</h2>
            </Reveal>
            <Reveal direction="right"><p className="lede">{cms.padsIntro}</p></Reveal>
          </div>
          <div className="padlist">
            {d.pads.items.filter((pad) => !pad.name.includes("[")).slice(0, 3).map((pad, index) => (
              <article className="pad rv" key={pad.name}>
                <span className="pad__index">{String(index + 1).padStart(2, "0")}</span>
                <span className="pad__role">{pad.role}</span>
                <h3>{pad.name}</h3>
                <p>{pad.body}</p>
                <span className="pad__coords"><Value locale={locale}>{pad.coords}</Value></span>
              </article>
            ))}
          </div>
          <Link href={`/${locale}/helipads`} className="link-arrow">{cms.moreLink}</Link>
        </div>
      </section>

      }
      <section className="cta cta--compact">
        <div className="wrap">
          <h2>{cms.ctaTitle}</h2>
          <Link href={`/${locale}/quote`} className="btn">{cms.ctaButton}</Link>
        </div>
      </section>
    </>
  );
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale } = await props.params;
  return withSeo(locale, "/about", await baseMetadata(props));
}
