import BusinessInquiryForm from "@/components/BusinessInquiryForm";
import CareersBody from "@/components/sections/CareersBody";
import WorkPaths from "@/components/sections/WorkPaths";
import WorkOptions from "@/components/sections/WorkOptions";
import type { SiteText } from "@/lib/cms-fields";
import type { Locale } from "@/lib/i18n";
import { workText } from "@/lib/work-text";

// The Work With Us page (asPage: its title is the h1): three pathways shown one at a time, each with its own anchor and form. Job seekers keep the careers content and CV upload;
// partners and investors send a first-contact enquiry (stored, never answered automatically). The wording is on the admin Text
// screen (Work With Us); the forms' own labels stay in lib/work-text.ts.
export default async function WorkSection({ locale, cms, wantedJob, asPage = false }: { locale: Locale; cms: SiteText; wantedJob?: string; asPage?: boolean }) {
  const t = {
    title: cms.workTitle, intro: cms.workIntro, close: workText[locale].close,
    seekers: cms.workSeekersTitle, seekersIntro: cms.workSeekersIntro, openSeekers: cms.workSeekersOpen,
    partners: cms.workPartnersTitle, partnersIntro: cms.workPartnersIntro, openPartners: cms.workPartnersOpen,
    investors: cms.workInvestorsTitle, investorsIntro: cms.workInvestorsIntro, openInvestors: cms.workInvestorsOpen,
  };
  const Title = asPage ? "h1" : "h2";
  // On the home page: three short cards, each opening its existing form below (WorkPaths). The /work page keeps the full layout.
  if (!asPage) {
    return (
      <section id="work" className="fig-section onepage-section work-page" aria-labelledby="work-title">
        <div className="fig-wrap">
          <Title id="work-title" className="fig-title">{t.title}</Title>
          <p className="fig-lede fig-lede--wide">{t.intro}</p>
          <WorkPaths closeLabel={t.close} paths={[
            { id: "job-seekers", title: t.seekers, intro: t.seekersIntro, open: t.openSeekers, panel: <CareersBody locale={locale} wantedJob={wantedJob} base={`/${locale}/work`} /> },
            { id: "partners", title: t.partners, intro: t.partnersIntro, open: t.openPartners, panel: <BusinessInquiryForm locale={locale} kind="partner" /> },
            { id: "investors", title: t.investors, intro: t.investorsIntro, open: t.openInvestors, panel: <BusinessInquiryForm locale={locale} kind="investor" note={cms.workInvestorsNote} /> },
          ]} />
        </div>
      </section>
    );
  }
  // The /work page: one option at a time (WorkOptions), each with its description and form (client request, December 2026).
  // Partners and investors use the same two-column layout as the job seekers' part: a heading and description beside the form, and
  // above it on a phone. No photos: the page is about the forms (22 December 2026).
  const business = (kind: "partner" | "investor", heading: string, intro: string, text: string) => (
    <section className="section">
      <div className="wrap careers-layout">
        <div className="career-intro">
          <h2>{heading}</h2>
          <p className="work-option__intro">{intro}</p>
          {text && <p className="work-option__intro">{text}</p>}
        </div>
        <BusinessInquiryForm locale={locale} kind={kind} note={kind === "investor" ? cms.workInvestorsNote : undefined} />
      </div>
    </section>
  );
  return (
    <section id="work" className="fig-section onepage-section work-page" aria-labelledby="work-title">
      <div className="fig-wrap">
        <Title id="work-title" className="fig-title">{t.title}</Title>
        <p className="fig-lede fig-lede--wide">{t.intro}</p>
      </div>
      <WorkOptions label={t.title} options={[
        { id: "job-seekers", label: t.seekers, panel: <CareersBody locale={locale} wantedJob={wantedJob} base={`/${locale}/work`} intro={t.seekersIntro} /> },
        { id: "partners", label: t.partners, panel: business("partner", cms.workPartnersHeading, t.partnersIntro, cms.workPartnersText) },
        { id: "investors", label: t.investors, panel: business("investor", cms.workInvestorsHeading, t.investorsIntro, cms.workInvestorsText) },
      ]} />
    </section>
  );
}
