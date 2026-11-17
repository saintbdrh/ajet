import Link from "next/link";
import type { SiteText } from "@/lib/cms-fields";
import type { Dict, Locale } from "@/lib/i18n";
import { vehicleRentalName } from "@/lib/journey";

// Figma footer: logo with a rule, four link columns, then copyright and the small print.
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
  const services: [string, string][] = [
    [`/${locale}/services/charter`, cms.serviceCharterName],
    [`/${locale}/services/catering`, cms.serviceCateringName],
    [`/${locale}/services/photography`, cms.servicePhotographyName],
    [`/${locale}/services/transfers`, cms.transfersName],
    [`/${locale}/airport-express`, cms.navAirportExpress],
    [`/${locale}/quote?service=vehicle`, vehicleRentalName[locale]],
  ];
  const company: [string, string][] = [
    [`/${locale}/fleet`, cms.navFleet],
    [`/${locale}/safety`, cms.navSafety],
    [`/${locale}/about`, cms.navAbout],
    [`/${locale}/helipads`, cms.navHelipads],
    [`/${locale}/careers`, cms.navCareers],
  ];
  const explore: [string, string][] = [
    [`/${locale}/estimate`, cms.navEstimate],
    [`/${locale}/lounges`, cms.navLounges],
    [`/${locale}/faq`, cms.footerFaqLink],
    [`/${locale}/quote`, cms.navQuote],
    [`/${locale}/privacy`, cms.footerPrivacyLink],
  ];
  const column = (title: string, links: [string, string][]) => (
    <nav className="fig-foot__col" aria-label={title}>
      {/* aria-level 2: the footer starts a new region, so its headings must not skip levels (styling unchanged). */}
      <h4 aria-level={2}>{title}</h4>
      <ul>{links.map(([href, label]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
    </nav>
  );

  return (
    <footer className="fig-foot">
      <div className="fig-wrap">
        <div className="fig-foot__brand">
          <Link href={`/${locale}`} className="fig-foot__logo">
            <img className="brand-logo" src="/img/brand/ajet-logo.svg" width="160" height="48" alt={brand} />
          </Link>
          <span className="fig-foot__rule" aria-hidden="true" />
        </div>
        <p className="fig-foot__tagline">{cms.footerTagline}</p>

        <div className="fig-foot__cols">
          {column(cms.navServices, services)}
          {column(cms.footerCompany, company)}
          {column(cms.footerExplore, explore)}
          <div className="fig-foot__col" id="contact">
            <h4 aria-level={2}>{cms.footerContactHeading}</h4>
            <ul>
              {phone && <li><a href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</a></li>}
              {email && <li><a href={`mailto:${email}`}>{email}</a></li>}
              <li className="fig-foot__address">{cms.footerAddress}</li>
              <li><Link href={`/${locale}/quote`}>{cms.footerContactLink}</Link></li>
            </ul>
          </div>
        </div>

        <div className="fig-foot__bottom">
          <span>{d.foot.rights}</span>
          <span>{d.foot.legal}</span>
          <a href="#top" className="fig-foot__top">{d.foot.backToTop} <span aria-hidden="true">↑</span></a>
        </div>
        <p className="fig-foot__note">{d.foot.note}</p>
        {d.credentials.items.some((item) => !item.includes("[")) && (
          <p className="fig-foot__note">{d.credentials.items.filter((item) => !item.includes("[")).join(" · ")}</p>
        )}
        {credits.length > 0 && (
          <p className="fig-foot__note">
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
