import Link from "next/link";
import type { SiteText } from "@/lib/cms-fields";
import { contactPhones } from "@/lib/phone";
import type { Dict, Locale } from "@/lib/i18n";
import { pageText } from "@/lib/text/page-text";

// The footer of the December 2026 design: the logo on a hairline that ends in the A-JET mark, four columns (services, company, help,
// contact) and one line with the copyright and the social links (Facebook and Instagram, when entered on the admin Text screen).
// Service links open their expandable cards on the home page; credits an admin gives a photo stay folded away.
const socialIcons = {
  facebook: <path d="M14 8.5V7c0-.8.4-1.2 1.3-1.2H17V3h-2.6C11.8 3 11 4.6 11 6.8v1.7H9V11h2v10h3V11h2.4l.4-2.5z" />,
  instagram: <><rect x="3.5" y="3.5" width="17" height="17" rx="4.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="17.2" cy="6.8" r="1.1" /></>,
};

export default function SiteFooter({
  locale,
  brand,
  d,
  cms,
  phone,
  email,
  credits = [],
  hasBlog = true,
  services = [],
}: {
  locale: Locale;
  brand: string;
  d: Dict;
  cms: SiteText;
  phone?: string;
  email?: string;
  credits?: [string, string][];
  /** False while no blog post is published: the Blog link is left out. */
  hasBlog?: boolean;
  /** The published services as [id, name], for the Services column. */
  services?: [string, string][];
}) {
  // Three columns of links: the services (as ordered on the admin Services screen), the company, and help; the contact details
  // (phones, email, address) sit beside them as #contact, which the header's Contact link opens.
  const columns: { label: string; links: [string, string][] }[] = [
    { label: d.foot.groupServices, links: services.slice(0, 6).map(([id, name]) => [`/${locale}/services/${id}`, name] as [string, string]) },
    { label: d.foot.company, links: [
      [`/${locale}/about`, cms.navAbout],
      [`/${locale}/fleet`, cms.navFleet],
      [`/${locale}/safety`, cms.navSafety],
      [`/${locale}/helipads`, cms.navHelipads],
      [`/${locale}/lounge`, cms.navLounges],
      [`/${locale}/shop`, cms.shopTitle],
      [`/${locale}/work`, d.foot.work],
      ...(hasBlog ? [[`/${locale}#home-blog`, d.foot.blog] as [string, string]] : []),
    ] },
    { label: d.foot.groupHelp, links: [
      [`/${locale}/estimate`, cms.navEstimate],
      [`/${locale}/faq`, cms.footerFaqLink],
      [`/${locale}/privacy`, cms.footerPrivacyLink],
    ] },
  ];

  const social = ([["facebook", "Facebook", cms.socialFacebook], ["instagram", "Instagram", cms.socialInstagram]] as const)
    .filter(([, , url]) => /^https?:\/\//.test(url.trim()));
  return (
    <footer className="fig-foot nd-foot">
      <div className="fig-wrap">
        <div className="fig-foot__main">
          <div className="fig-foot__intro nd-foot__rule">
            <Link href={`/${locale}`} className="fig-foot__logo">
              <img className="brand-logo" src="/img/brand/ajet-logo.svg" width="160" height="48" alt={brand} />
            </Link>
            <span className="nd-foot__line" aria-hidden="true" />
            <img className="nd-foot__mark" src="/img/brand/ajet-symbol.svg" width="80" height="54" alt="" aria-hidden="true" />
          </div>
          <nav className="fig-foot__links" aria-label={cms.footerExplore}>
            {columns.map((column) => (
              <div className="fig-foot__col" key={column.label}>
                <p className="fig-foot__heading">{column.label}</p>
                <ul>{column.links.map(([href, label]) => <li key={href}>
                  {href.startsWith("#") || href.startsWith(`/${locale}#`) ? <a href={href}>{label}</a> : <Link href={href}>{label}</Link>}
                </li>)}</ul>
              </div>
            ))}
          </nav>
          <div className="fig-foot__col" id="contact" role="group" aria-label={cms.footerContactHeading}>
            <p className="fig-foot__heading">{cms.footerContactHeading}</p>
            <ul>
              {contactPhones(phone).map((item) => <li key={item.href}><a href={item.href}>{item.label}</a></li>)}
              {email && <li><a href={`mailto:${email}`}>{email}</a></li>}
              <li className="fig-foot__address">{cms.footerAddress}</li>
            </ul>
          </div>
        </div>

        <div className="fig-foot__bottom" role="group" aria-label={cms.footerCompany}>
          <span>{d.foot.rights}</span>
          {social.length > 0 && (
            <span className="nd-foot__social">
              {social.map(([id, name, url]) => (
                <a key={id} href={url.trim()} target="_blank" rel="noreferrer" aria-label={name}>
                  <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" fill="currentColor">{socialIcons[id]}</svg>
                </a>
              ))}
            </span>
          )}
        </div>
        {d.credentials.items.some((item) => !item.includes("[")) && (
          <p className="fig-foot__note">{d.credentials.items.filter((item) => !item.includes("[")).join(" · ")}</p>
        )}
        {credits.length > 0 && (
          <details className="fig-foot__credits">
            <summary>{pageText[locale === "mn" ? "mn" : "en"].footer.photoCredits}</summary>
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
