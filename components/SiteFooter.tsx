import Link from "next/link";
import type { SiteText } from "@/lib/cms-fields";
import type { Dict, Locale } from "@/lib/i18n";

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
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="foot__top">
          <div className="foot__brand">
            <Link href={`/${locale}`} className="foot__wordmark">
              <img className="brand-logo" src="/img/brand/ajet-logo.svg" width="170" height="51" alt={brand} />
            </Link>
            <p>{cms.footerTagline}</p>
            <ul className="foot__creds">
              {d.credentials.items.filter((item) => !item.includes("[")).map((item) => <li key={item}>{item}</li>)}
            </ul>
          </div>

          <nav className="foot__col" aria-label={cms.footerExplore}>
            <h4>{cms.footerExplore}</h4>
            <ul>
              <li><Link href={`/${locale}/estimate`}>{cms.navEstimate}</Link></li>
              <li><Link href={`/${locale}/fleet`}>{cms.navFleet}</Link></li>
              <li><Link href={`/${locale}/services`}>{cms.navServices}</Link></li>
              <li><Link href={`/${locale}/safety`}>{cms.navSafety}</Link></li>
              <li><Link href={`/${locale}/about`}>{cms.navAbout}</Link></li>
              <li><Link href={`/${locale}/helipads`}>{cms.navHelipads}</Link></li>
              <li><Link href={`/${locale}/estimate#tours`}>{cms.navTours}</Link></li>
              <li><Link href={`/${locale}/faq`}>{cms.footerFaqLink}</Link></li>
            </ul>
          </nav>

          <nav className="foot__col" aria-label={cms.footerCompany}>
            <h4>{cms.footerCompany}</h4>
            <ul>
              <li><Link href={`/${locale}/airport-express`}>{cms.navAirportExpress}</Link></li>
              <li><Link href={`/${locale}/lounges`}>{cms.navLounges}</Link></li>
              <li><Link href={`/${locale}/privacy`}>{cms.footerPrivacyLink}</Link></li>
              <li><Link href={`/${locale}/careers`}>{cms.navCareers}</Link></li>
              <li><Link href={`/${locale}/quote`}>{cms.navQuote}</Link></li>


              <li><a href={`/${locale}#contact`}>{cms.footerContactLink}</a></li>
            </ul>
          </nav>

          <div className="foot__col" id="contact">
            <h4>{cms.footerContactHeading}</h4>
            <ul>
              {phone && <li><a href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</a></li>}
              {email && <li><a href={`mailto:${email}`}>{email}</a></li>}
              <li className="foot__address">{cms.footerAddress}</li>
            </ul>
          </div>
        </div>

        <div className="foot__legal">
          <span>{d.foot.rights}</span>
          <span>{d.foot.legal}</span>
          <a href="#top" className="foot__top-link">{d.foot.backToTop} <span aria-hidden="true">↑</span></a>
        </div>

        <p className="foot__note">{d.foot.note}</p>
        {credits.length > 0 && (
          <p className="foot__note foot__note--credit">
            {locale === "mn" ? "Бусад зургийн эх сурвалж:" : "Additional photography:"}{" "}
            {credits.map(([text, url], index) => (
              <span key={text}>
                {index > 0 && " · "}
                {url ? <a href={url} target="_blank" rel="noreferrer">{text}</a> : text}
              </span>
            ))}
          </p>
        )}
      </div>
    </footer>
  );
}
