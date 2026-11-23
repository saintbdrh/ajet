import SlotImage from "@/components/SlotImage";
import Link from "next/link";
import ArrowIcon from "@/components/ArrowIcon";
import type { SiteText } from "@/lib/cms-fields";
import type { Locale } from "@/lib/i18n";
import type { MediaSlot } from "@/lib/media";

export default function PersonalJourneys({ locale, cms, section, slots = [] }: { locale: Locale; cms: SiteText; section: "audience" | "signature" | "care" | "closing"; slots?: readonly MediaSlot[] }) {
  const enquiry = (journey: string) => `/${locale}/quote?service=charter&journey=${journey}`;

  if (section === "audience") {
    const paths = [
      { title: cms.commExecutiveTitle, body: cms.commExecutiveBody, link: cms.commExecutiveLink, journey: "executive" },
      { title: cms.commLeisureTitle, body: cms.commLeisureBody, link: cms.commLeisureLink, journey: "leisure" },
      { title: cms.commPartnerTitle, body: cms.commPartnerBody, link: cms.commPartnerLink, journey: "partner" },
    ];
    return (
      <section className="personal-paths fig-section" aria-labelledby="personal-title">
        <div className="fig-wrap">
          <p className="personal-kicker">{cms.commKicker}</p>
          <div className="personal-heading"><h2 className="fig-title" id="personal-title">{cms.commTitle}</h2><p>{cms.commIntro}</p></div>
          <div className="personal-paths__grid">
            {paths.map((path, index) => (
              <Link className="personal-path" href={enquiry(path.journey)} key={path.journey}>
                <span className="personal-path__number" aria-hidden="true">0{index + 1}</span>
                <h3>{path.title}</h3><p>{path.body}</p>
                <span className="personal-link">{path.link}<ArrowIcon /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (section === "signature") return (
    <section className="personal-signatures fig-section" data-ajet-item="signature" aria-labelledby="signature-title">
      <div className="fig-wrap">
        <p className="personal-kicker">{cms.commSignatureKicker}</p>
        <div className="personal-heading"><h2 className="fig-title" id="signature-title">{cms.commSignatureTitle}</h2><p>{cms.commSignatureIntro}</p></div>
        <div className="personal-signatures__grid">
          {[
            { title: cms.commEscapeTitle, body: cms.commEscapeBody, photo: "home-signature-1", journey: "leisure" },
            { title: cms.commCelebrationTitle, body: cms.commCelebrationBody, photo: "home-signature-2", journey: "celebration" },
          ].map((idea) => (
            <article className="personal-idea" key={idea.journey}>
              <div className="personal-idea__photo"><SlotImage slots={slots} slot={idea.photo} locale={locale} width="1400" height="1008" loading="lazy" /></div>
              <div className="personal-idea__copy"><h3>{idea.title}</h3><p>{idea.body}</p><Link className="personal-link" href={enquiry(idea.journey)}>{cms.commSignatureLink}<ArrowIcon /></Link></div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );

  // The closing call to action stands on its own, so "how it works" can move up the page without taking it along.
  if (section === "closing") return (
    <section className="personal-closing" aria-labelledby="closing-title">
      <div className="fig-wrap"><h2 className="fig-title" id="closing-title">{cms.commClosingTitle}</h2><p>{cms.commClosingBody}</p><Link className="fig-button fig-button--light" href={`/${locale}/quote`}>{cms.commClosingLink}<ArrowIcon /></Link></div>
    </section>
  );

  return (
    <>
      <section className="personal-care fig-section" aria-labelledby="care-title">
        <div className="fig-wrap">
          <p className="personal-kicker">{cms.commCareKicker}</p>
          <div className="personal-heading"><h2 className="fig-title" id="care-title">{cms.commCareTitle}</h2><Link className="personal-link" href={`/${locale}/safety`}>{cms.commCareLink}<ArrowIcon /></Link></div>
          <ol className="personal-care__steps">
            {[
              { title: cms.commCare1Title, body: cms.commCare1Body },
              { title: cms.commCare2Title, body: cms.commCare2Body },
              { title: cms.commCare3Title, body: cms.commCare3Body },
            ].map((step) => <li key={step.title}><h3>{step.title}</h3><p>{step.body}</p></li>)}
          </ol>
        </div>
      </section>
    </>
  );
}
