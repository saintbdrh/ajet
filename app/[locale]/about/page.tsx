import { withSeo } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Reveal from "@/components/Reveal";
import PartnerMark from "@/components/booking/PartnerMark";
import { SafetyMaintenance } from "@/components/home/HomeFeatures";
import { partners, partnerStrip } from "@/lib/partners";
import Value from "@/components/Value";
import { getMediaSlots, getSiteText, mediaUrl } from "@/lib/content";
import { isLocale, t } from "@/lib/i18n";
import { CtaBand } from "@/components/home/HomeSections";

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
  const mn = locale === "mn";
  // Only full web addresses are linked; an empty field hides that channel.
  const social = ([["Facebook", cms.socialFacebook], ["Instagram", cms.socialInstagram], ["YouTube", cms.socialYoutube], ["LinkedIn", cms.socialLinkedin]] as const)
    .filter(([, href]) => /^https:\/\/\S+$/.test(href.trim())).map(([label, href]) => [label, href.trim()] as const);

  return (
    <div className="nd-page">
      <header className="fig-wrap nd-pagehead"><h1 className="nd-page-title">{cms.aboutTitle}</h1><p className="nd-lede">{cms.aboutIntro}</p></header>

      <section className="section" id="profile">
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
                <Link href={`/${locale}/work`} className="link-arrow">{cms.navCareers}</Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Safety and maintenance (#safety), moved here from the home page at the client's request (December 2026). */}
      <SafetyMaintenance locale={locale} cms={cms} />

      {/* The landing sites are on /helipads, from the admin Routes screen (December 2026). */}
      {/* Partners (client brief, section 6): each shows its logo once supplied (lib/partners.ts), otherwise its name. */}
      <section className="section about-partners" id="partners" aria-labelledby="partners-title">
        <div className="wrap">
          <h2 id="partners-title">{mn ? "Хамтрагч байгууллагууд" : "Partners"}</h2>
          <ul className="partner-strip">
            {partnerStrip.map((id) => <li key={id}><PartnerMark id={id} size="md" /><small>{partners[id].role[locale]}</small></li>)}
          </ul>
        </div>
      </section>

      {/* Social Media (About Us menu): the channels filled in on the Text screen. */}
      <section className="section section--alt about-social" id="social" aria-labelledby="social-title">
        <div className="wrap">
          <h2 id="social-title">{mn ? "Сошиал сувгууд" : "Social media"}</h2>
          {social.length > 0
            ? <ul className="social-list">{social.map(([label, href]) => <li key={label}><a href={href} target="_blank" rel="noreferrer">{label}</a></li>)}</ul>
            : <p className="lede">{mn ? "Манай сошиал сувгуудын холбоос удахгүй нэмэгдэнэ." : "Links to our social channels are coming soon."}</p>}
        </div>
      </section>

      <CtaBand locale={locale} cms={cms} />
    </div>
  );
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale } = await props.params;
  return withSeo(locale, "/about", await baseMetadata(props));
}
