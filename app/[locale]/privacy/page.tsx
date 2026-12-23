import { withSeo } from "@/lib/seo";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { getSiteText } from "@/lib/content";
import { PRIVACY_UPDATED, privacyText } from "@/lib/privacy";

// Privacy policy and cookies. The text is in lib/privacy.ts; the contact details come from the admin Text screen (footer contact).
async function baseMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return isLocale(locale) ? { title: privacyText[locale].title, description: privacyText[locale].lede } : {};
}

export default async function Privacy({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = privacyText[locale];
  const cms = await getSiteText(locale);
  const updated = new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : locale === "zh" ? "zh-CN" : "en-GB", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })
    .format(new Date(`${PRIVACY_UPDATED}T00:00:00Z`));
  const phones = cms.contactPhone.split(",").map((value) => value.trim()).filter(Boolean);
  const email = cms.contactEmail.trim();

  return <>
    <header className="pagehead">
      <div className="wrap">
        <p className="eyebrow">A-JET / {t.kicker}</p>
        <h1>{t.title}</h1>
        <p className="lede">{t.lede}</p>
        <p className="privacy-updated">{t.updated}: <time dateTime={PRIVACY_UPDATED}>{updated}</time></p>
      </div>
    </header>
    <section className="section">
      <div className="wrap privacy-copy">
        <nav aria-label={t.contents} className="privacy-toc">
          <p>{t.contents}</p>
          <ol>
            {t.sections.map((section) => <li key={section.id}><a href={`#${section.id}`}>{section.heading}</a></li>)}
            <li><a href="#contact">{t.contactHeading}</a></li>
          </ol>
        </nav>
        {t.sections.map((section) => {
          // A paragraph ending in ":" introduces the list, so it goes above it; the others follow the list.
          const intro = section.items && section.paragraphs?.[0]?.endsWith(":") ? section.paragraphs[0] : null;
          const after = (section.paragraphs ?? []).filter((paragraph) => paragraph !== intro);
          return (
            <section key={section.id} id={section.id}>
              <h2>{section.heading}</h2>
              {intro && <p>{intro}</p>}
              {section.items && <ul>{section.items.map((item) => <li key={item}>{item}</li>)}</ul>}
              {after.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            </section>
          );
        })}
        <section id="contact">
          <h2>{t.contactHeading}</h2>
          <p>{t.contactIntro}</p>
          <dl className="privacy-contact">
            <div><dt>{t.address}</dt><dd>{t.controller}, {cms.footerAddress}</dd></div>
            {phones.length > 0 && <div><dt>{t.phone}</dt><dd>{phones.map((phone, index) => <span key={phone}>{index > 0 && ", "}<a href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</a></span>)}</dd></div>}
            {email && <div><dt>{t.email}</dt><dd><a href={`mailto:${email}`}>{email}</a></dd></div>}
          </dl>
        </section>
      </div>
    </section>
  </>;
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale } = await props.params;
  return withSeo(locale, "/privacy", await baseMetadata(props));
}
