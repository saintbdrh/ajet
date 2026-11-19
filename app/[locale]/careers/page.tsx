import SlotImage from "@/components/SlotImage";
import { withSeo } from "@/lib/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CareerInterestForm from "@/components/CareerInterestForm";
import { getDatabase } from "@/lib/db";
import { experienceCopy } from "@/lib/experiences";
import { getOpenJobs } from "@/lib/hr";
import { getMediaSlots, getSiteText } from "@/lib/content";
import { isLocale } from "@/lib/i18n";

async function baseMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const cms = await getSiteText(locale);
  return { title: cms.navCareers, description: cms.careerIntro };
}
export default async function Careers({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ job?: string }> }) {
  const [{ locale }, { job: wantedJob }] = await Promise.all([params, searchParams]); if (!isLocale(locale)) notFound(); const [cms, slots] = await Promise.all([getSiteText(locale), getMediaSlots()]);
  const db = await getDatabase().catch(() => null);
  const jobs = db ? await getOpenJobs(db).catch(() => []) : [];
  const d = experienceCopy[locale];
  const mn = locale === "mn";
  const deadline = (value: string) => new Intl.DateTimeFormat(mn ? "mn-MN" : "en-GB", { dateStyle: "long", timeZone: "Asia/Ulaanbaatar" }).format(new Date(`${value}T00:00:00Z`));
  const enabled = Boolean(process.env.DATABASE_URL) && (process.env.NODE_ENV !== "production" || Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY));
  return <><header className="pagehead experience-head"><div className="wrap"><p className="eyebrow">{cms.careerKicker}</p><h1>{cms.careerTitle}</h1><p className="lede">{cms.careerIntro}</p></div></header>
    <section className="section"><div className="wrap careers-layout"><div className="career-intro"><SlotImage slots={slots} slot="careers-intro" locale={locale} width="1200" height="675" /><h2>{cms.careerOpenPositions}</h2>{jobs.length === 0 ? <p className="lede">{cms.careerNoPositions}</p> : (
          <ul className="job-list">{jobs.map((job) => {
            const title = mn ? job.titleMn : job.titleEn, department = mn ? job.departmentMn : job.departmentEn, location = mn ? job.locationMn : job.locationEn;
            const summary = mn ? job.summaryMn : job.summaryEn, description = mn ? job.descriptionMn : job.descriptionEn;
            const meta = [department, location, d.jobTypes[job.employmentType as keyof typeof d.jobTypes]].filter(Boolean).join(" · ");
            return <li className="job" key={job.id} id={`job-${job.id}`}>
              <h3>{title}</h3>
              <p className="job__meta">{meta}{job.closesOn && <> · {d.applyBy}: {deadline(job.closesOn)}</>}</p>
              {summary && <p>{summary}</p>}
              {description && <details><summary>{d.more}</summary><p className="job__description">{description}</p></details>}
              <a className="link-arrow" href={`/${locale}/careers?job=${job.id}#apply`}>{d.applyNow}</a>
            </li>;
          })}</ul>
        )}</div><div id="apply"><CareerInterestForm locale={locale} enabled={enabled} defaultJob={wantedJob ?? ""} jobs={jobs.map((job) => ({ id: job.id, title: mn ? job.titleMn : job.titleEn }))} /></div></div></section></>;
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale } = await props.params;
  return withSeo(locale, "/careers", await baseMetadata(props));
}
