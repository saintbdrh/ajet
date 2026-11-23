import Link from "next/link";
import type { SiteText } from "@/lib/cms-fields";
import { contactPhones } from "@/lib/phone";
import type { Dict, Locale } from "@/lib/i18n";

// Minimal footer: logo and tagline, five main links, contact, then one line of small print. Photo credits stay, folded away.
export default function SiteFooter({
  locale,
  brand,
  d,
  cms,
  phone,
  email,
  credits = [],
}: {
  locale: Locale;
  brand: string;
  d: Dict;
  cms: SiteText;
  phone?: string;
  email?: string;
  credits?: [string, string][];
}) {
  // A short list: everything else (airport express, lounges, helipads, careers, vehicles) is one click away on Services and About.
  const links: [string, string][] = [
    [`/${locale}/services`, cms.navServices],
    [`/${locale}/fleet`, cms.navFleet],
    [`/${locale}/safety`, cms.navSafety],
    [`/${locale}/about`, cms.navAbout],
    [`/${locale}/faq`, cms.footerFaqLink],
  ];

  return (
    <footer className="fig-foot">
      <div className="fig-wrap">
        <div className="fig-foot__main">
          <div className="fig-foot__intro">
            <Link href={`/${locale}`} className="fig-foot__logo">
              <img className="brand-logo" src="/img/brand/ajet-logo.svg" width="160" height="48" alt={brand} />
            </Link>
            <p className="fig-foot__tagline">{cms.footerTagline}</p>
          </div>
          <nav className="fig-foot__col" aria-label={cms.footerExplore}>
            <ul>{links.map(([href, label]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
          </nav>
          <div className="fig-foot__col" id="contact" role="group" aria-label={cms.footerContactHeading}>
            <ul>
              {contactPhones(phone).map((item) => <li key={item.href}><a href={item.href}>{item.label}</a></li>)}
              {email && <li><a href={`mailto:${email}`}>{email}</a></li>}
              <li className="fig-foot__address">{cms.footerAddress}</li>
              <li><Link href={`/${locale}/quote`}>{cms.footerContactLink}</Link></li>
            </ul>
          </div>
        </div>

        <div className="fig-foot__bottom" role="group" aria-label={cms.footerCompany}>
          <span>{d.foot.rights}</span>
          <Link href={`/${locale}/privacy`}>{cms.footerPrivacyLink}</Link>
          <a href="#top" className="fig-foot__top">{d.foot.backToTop} <span aria-hidden="true">↑</span></a>
        </div>
        {d.credentials.items.some((item) => !item.includes("[")) && (
          <p className="fig-foot__note">{d.credentials.items.filter((item) => !item.includes("[")).join(" · ")}</p>
        )}
        {credits.length > 0 && (
          <details className="fig-foot__credits">
            <summary>{locale === "mn" ? "Зургийн эх сурвалж" : "Photo credits"}</summary>
            <p>
              {credits.map(([text, url], index) => (
                <span key={text}>
                  {index > 0 && " · "}
                  {url ? <a href={url} target="_blank" rel="noreferrer">{text}</a> : text}
                </span>
              ))}
            </p>
          </details>
        )}
      </div>
    </footer>
  );
}
