import { withSeo } from "@/lib/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Reveal from "@/components/Reveal";
import Value from "@/components/Value";
import { getSiteText } from "@/lib/content";
import { isLocale, t } from "@/lib/i18n";
import { CtaBand } from "@/components/home/HomeSections";
import { pageText } from "@/lib/text/page-text";

const aocScan = { small: "/img/certificates/aoc-at-015-1200.webp", full: "/img/certificates/aoc-at-015.webp" };

async function baseMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: isLocale(locale) ? (await getSiteText(locale)).safetyTitle : "" };
}

export default async function Safety({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const cms = await getSiteText(locale);
  const d = t(locale);
  // The first certificate is the air operator certificate. With its scan (supplied by the client, December 2026) it gets its own
  // section; the others are cards beside the checklist once their details are confirmed.
  const confirmed = d.safety.certs.map((cert, index) => ({ ...cert, scan: index === 0 ? aocScan : null })).filter((cert) => !cert.title.includes("["));
  const aoc = confirmed.find((cert) => cert.scan);
  const publicCerts = confirmed.filter((cert) => !cert.scan);
  const text = pageText[locale].safety;
  const credentials = d.credentials.items.filter((item) => !item.includes("["));

  return (
    <>
      <header className="pagehead pagehead--statement">
        <div className="wrap">
          <p className="eyebrow">{cms.safetyKicker}</p>
          {/* The title is shown on the About page; here it stays for search engines and screen readers only (client request, December 2026). */}
          <h1 className="visually-hidden">{cms.safetyTitle}</h1>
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

      {/* The air operator certificate as a sheet of paper, large enough to read, with its facts in one line (client choice, December 2026). */}
      {aoc?.scan && (
        <section className="section cert-section" aria-labelledby="certificate">
          <div className="wrap">
            <h2 className="subhead" id="certificate">{text.certificateHeading}</h2>
            <figure className="cert-sheet">
              <img src={aoc.scan.full} srcSet={`${aoc.scan.small} 1200w, ${aoc.scan.full} 2400w`} sizes="(max-width: 1000px) 100vw, 960px"
                width="2400" height="1710" alt={text.certificateScanAlt} loading="lazy" />
              <figcaption><strong>{aoc.title}</strong> · {aoc.body}</figcaption>
            </figure>
          </div>
        </section>
      )}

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
      {/* The closing band shared with the About page and the other inner pages (December 2026). */}
      <CtaBand locale={locale} cms={cms} />
    </>
  );
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale } = await props.params;
  return withSeo(locale, "/safety", await baseMetadata(props));
}
