import { withSeo } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Reveal from "@/components/Reveal";
import Value from "@/components/Value";
import { getSiteText } from "@/lib/content";
import { isLocale, t } from "@/lib/i18n";
import RollLabel from "@/components/RollLabel";

async function baseMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: isLocale(locale) ? (await getSiteText(locale)).safetyTitle : "" };
}

export default async function Safety({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const cms = await getSiteText(locale);
  const d = t(locale);
  const publicCerts = d.safety.certs.filter((cert) => !cert.title.includes("["));
  const credentials = d.credentials.items.filter((item) => !item.includes("["));

  return (
    <>
      <header className="pagehead pagehead--statement">
        <div className="wrap">
          <p className="eyebrow">{cms.safetyKicker}</p>
          <h1>{cms.safetyTitle}</h1>
          <p className="lede">{cms.safetyIntro}</p>
        </div>
      </header>

      <section className="section">
        <div className="wrap safety__body">
          <div>
            <h2 className="subhead">{cms.safetySubhead}</h2>
            <ul className="checks checks--large">
              {d.safety.points.map((point) => <li key={point}><span aria-hidden="true">✓</span>{point}</li>)}
            </ul>
          </div>
          {publicCerts.length > 0 && <div className="certs certs--stack">
            {publicCerts.map((cert) => (
              <article className="cert" key={cert.label}>
                <span className="cert__label">{cert.label}</span>
                <h3><Value locale={locale}>{cert.title}</Value></h3>
                <p>{cert.body}</p>
              </article>
            ))}
          </div>}
        </div>
      </section>

      <section className="section section--alt" aria-labelledby="no-fly">
        <div className="wrap safety__body">
          <Reveal>
            <h2 className="subhead" id="no-fly">{d.safety.noFly.heading}</h2>
            <p className="lede">{d.safety.noFly.intro}</p>
            <ul className="checks checks--large">
              {d.safety.noFly.checks.map((item) => <li key={item}><span aria-hidden="true">✓</span>{item}</li>)}
            </ul>
          </Reveal>
          <div className="certs certs--stack">
            <article className="cert">
              <span className="cert__label">{d.safety.noFly.postponeLabel}</span>
              <h3>{d.safety.noFly.postponeTitle}</h3>
              <p>{d.safety.noFly.postponeBody}</p>
            </article>
          </div>
        </div>
      </section>

      {credentials.length > 0 && <section className="section">
        <div className="wrap narrow">
          <Reveal>
            <p className="eyebrow">{d.credentials.label}</p>
            <ul className="credrow">
              {credentials.map((item) => <li key={item}><Value locale={locale}>{item}</Value></li>)}
            </ul>
            <p className="note note--block">{d.credentials.note}</p>

          </Reveal>
        </div>
      </section>

      }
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
  return withSeo(locale, "/safety", await baseMetadata(props));
}
