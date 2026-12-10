import CareerInterestForm from "@/components/CareerInterestForm";
import SlotImage from "@/components/SlotImage";
import { getMediaSlots, getSiteText } from "@/lib/content";
import { getDatabase } from "@/lib/db";
import { experienceCopy } from "@/lib/experiences";
import { getOpenJobs } from "@/lib/hr";
import type { Locale } from "@/lib/i18n";

// The open positions and the career interest form, used by the Careers page and by the Job Seekers part of the
// Work With Us section on the home page. `base` is the page the "Apply" links return to (the page that shows this form).
export default async function CareersBody({ locale, wantedJob, base }: { locale: Locale; wantedJob?: string; base: string }) {
  const [cms, slots] = await Promise.all([getSiteText(locale), getMediaSlots()]);
  const db = await getDatabase().catch(() => null);
  const jobs = db ? await getOpenJobs(db).catch(() => []) : [];
  const d = experienceCopy[locale];
  const mn = locale === "mn";
  const deadline = (value: string) => new Intl.DateTimeFormat(mn ? "mn-MN" : "en-GB", { dateStyle: "long", timeZone: "Asia/Ulaanbaatar" }).format(new Date(`${value}T00:00:00Z`));
  const enabled = Boolean(process.env.DATABASE_URL) && (process.env.NODE_ENV !== "production" || Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY));
  return <>
    <section className="section"><div className="wrap careers-layout"><div className="career-intro"><SlotImage slots={slots} slot="careers-intro" locale={locale} width="1200" height="675" loading="lazy" /><h2>{cms.careerOpenPositions}</h2><p className="career-requirement"><strong>{d.requirementTitle}:</strong> {d.requirement}</p>{jobs.length === 0 ? <p className="lede">{cms.careerNoPositions}</p> : (
          <ul className="job-list">{jobs.map((job) => {
            const title = mn ? job.titleMn : job.titleEn, department = mn ? job.departmentMn : job.departmentEn, location = mn ? job.locationMn : job.locationEn;
            const summary = mn ? job.summaryMn : job.summaryEn, description = mn ? job.descriptionMn : job.descriptionEn;
            const meta = [department, location, d.jobTypes[job.employmentType as keyof typeof d.jobTypes]].filter(Boolean).join(" · ");
            return <li className="job" key={job.id} id={`job-${job.id}`}>
              <h3>{title}</h3>
              <p className="job__meta">{meta}{job.closesOn && <> · {d.applyBy}: {deadline(job.closesOn)}</>}</p>
              {summary && <p>{summary}</p>}
              {description && <details><summary>{d.more}</summary><p className="job__description">{description}</p></details>}
              <a className="link-arrow" href={`${base}?job=${job.id}#apply`}>{d.applyNow}</a>
            </li>;
          })}</ul>
        )}</div><div id="apply"><CareerInterestForm locale={locale} enabled={enabled} defaultJob={wantedJob ?? ""} jobs={jobs.map((job) => ({ id: job.id, title: mn ? job.titleMn : job.titleEn }))} /></div></div></section></>;
}
