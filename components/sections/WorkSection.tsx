import BusinessInquiryForm from "@/components/BusinessInquiryForm";
import CareersBody from "@/components/sections/CareersBody";
import WorkPaths from "@/components/sections/WorkPaths";
import type { SiteText } from "@/lib/cms-fields";
import type { Locale } from "@/lib/i18n";
import { workText } from "@/lib/work-text";

// The Work With Us page (asPage: its title is the h1): three pathways, each with its own anchor and form. Job seekers keep the careers content and CV upload;
// partners and investors send a first-contact enquiry (stored, never answered automatically). The wording is on the admin Text
// screen (Work With Us); the forms' own labels stay in lib/work-text.ts.
export default function WorkSection({ locale, cms, wantedJob, asPage = false }: { locale: Locale; cms: SiteText; wantedJob?: string; asPage?: boolean }) {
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
  return (
    <section id="work" className="fig-section onepage-section work-page" aria-labelledby="work-title">
      <div className="fig-wrap">
        <Title id="work-title" className="fig-title">{t.title}</Title>
        <p className="fig-lede fig-lede--wide">{t.intro}</p>
      </div>

      <div id="job-seekers" className="work-path">
        <div className="wrap work-path__head"><h3>{t.seekers}</h3><p className="lede">{t.seekersIntro}</p></div>
        <CareersBody locale={locale} wantedJob={wantedJob} base={`/${locale}/work`} />
      </div>

      <div className="wrap work-pair">
        <div id="partners" className="work-path">
          <h3>{t.partners}</h3>
          <p className="lede">{t.partnersIntro}</p>
          <BusinessInquiryForm locale={locale} kind="partner" />
        </div>
        <div id="investors" className="work-path">
          <h3>{t.investors}</h3>
          <p className="lede">{t.investorsIntro}</p>
          <BusinessInquiryForm locale={locale} kind="investor" note={cms.workInvestorsNote} />
        </div>
      </div>
    </section>
  );
}
