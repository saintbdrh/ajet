import { withSeo } from "@/lib/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SlotImage from "@/components/SlotImage";
import PartnerMark from "@/components/booking/PartnerMark";
import { partners, partnerStrip } from "@/lib/partners";
import { getMediaSlots, getSiteText } from "@/lib/content";
import { isLocale } from "@/lib/i18n";
import { BarHeading, CtaBand } from "@/components/home/HomeSections";
import { pageText } from "@/lib/text/page-text";
import { loc } from "@/lib/zh";

async function baseMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: isLocale(locale) ? (await getSiteText(locale)).aboutTitle : "" };
}

export default async function About({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [cms, slots] = await Promise.all([getSiteText(locale), getMediaSlots()]);
  const mn = locale === "mn";
  const text = pageText[locale].about;
  // Only full web addresses are linked; an empty field hides that channel.
  const social = ([["Facebook", cms.socialFacebook], ["Instagram", cms.socialInstagram], ["YouTube", cms.socialYoutube], ["LinkedIn", cms.socialLinkedin]] as const)
    .filter(([, href]) => /^https:\/\/\S+$/.test(href.trim())).map(([label, href]) => [label, href.trim()] as const);

  return (
    // Built from the home page pieces (December 2026): the photo hero, full-width photos and gold bar headings. The figures are on the
    // home page and safety on /safety, so neither is repeated here (client request).
    <div className="nd-page nd-about">
      <section className="fig-hero about-hero" aria-labelledby="about-title">
        <SlotImage className="fig-hero__photo" slots={slots} slot="corporate" locale={locale} width="1600" height="900" fetchPriority="high" />
        <div className="fig-wrap fig-hero__copy">
          <h1 id="about-title">{cms.aboutTitle}</h1>
          <p className="fig-hero__lede">{cms.aboutIntro}</p>
        </div>
      </section>

      {/* How the team works, as plain text on the page: three photos in a row read as one long picture (22 December 2026). */}
      <section className="fig-section about-profile" id="profile" aria-labelledby="profile-title">
        <div className="wrap">
          <BarHeading id="profile-title" gold>{text.workTitle}</BarHeading>
          <p className="about-profile__text">{cms.aboutBody}</p>
        </div>
      </section>

      {/* One photo edge to edge with the words on it, as in the home hero. */}
      <section className="fig-hero about-band about-band--top" id="why" aria-labelledby="why-title">
        <SlotImage className="fig-hero__photo" slots={slots} slot="about-why" locale={locale} width="2400" height="1350" loading="lazy" />
        <div className="fig-wrap fig-hero__copy">
          <BarHeading id="why-title" gold>{text.whyTitle}</BarHeading>
          <ul className="about-points">
            {text.whyPoints.map((point) => <li key={point.title}><h3>{point.title}</h3><p>{point.body}</p></li>)}
          </ul>
        </div>
      </section>

      {/* The landing sites are on /helipads, from the admin Routes screen (December 2026). */}
      {/* Partners (client brief, section 6): each shows its logo once supplied (lib/partners.ts), otherwise its name. */}
      <section className="fig-section about-partners" id="partners" aria-labelledby="partners-title">
        <div className="wrap">
          <BarHeading id="partners-title">{text.partners}</BarHeading>
          <ul className="partner-strip about-partners__row">
            {partnerStrip.map((id) => <li key={id}><PartnerMark id={id} size="md" light /><small>{loc(partners[id].title, locale)}</small></li>)}
          </ul>
        </div>
      </section>

      {/* Social Media: the channels filled in on the Text screen. Hidden until at least one is filled in (the footer shows the icons too). */}
      {social.length > 0 && (
        <section className="section section--alt about-social" id="social" aria-labelledby="social-title">
          <div className="wrap">
            <h2 id="social-title">{text.socialMedia}</h2>
            <ul className="social-list">{social.map(([label, href]) => <li key={label}><a href={href} target="_blank" rel="noreferrer">{label}</a></li>)}</ul>
          </div>
        </section>
      )}

      <CtaBand locale={locale} cms={cms} />
    </div>
  );
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale } = await props.params;
  return withSeo(locale, "/about", await baseMetadata(props));
}
