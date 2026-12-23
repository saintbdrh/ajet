import CareerInterestForm from "@/components/CareerInterestForm";
import { getSiteText } from "@/lib/content";
import { getDatabase } from "@/lib/db";
import { experienceCopy } from "@/lib/experiences";
import { getOpenJobs } from "@/lib/hr";
import type { Locale } from "@/lib/i18n";
import { loc, zhBody } from "@/lib/zh";

// The open positions and the career interest form, used by the Careers page and by the Job Seekers part of the
// Work With Us section on the home page. `base` is the page the "Apply" links return to (the page that shows this form).
// `intro` ("see the open positions") shows only while a position is open; until then the no-positions line says what to do.
export default async function CareersBody({ locale, wantedJob, base, intro }: { locale: Locale; wantedJob?: string; base: string; intro?: string }) {
  const cms = await getSiteText(locale);
  const db = await getDatabase().catch(() => null);
  const jobs = db ? await getOpenJobs(db).catch(() => []) : [];
  const d = experienceCopy[locale];
  const mn = locale === "mn";
  const pickJob = (a: string, b: string) => loc({ mn: a, en: b }, locale);
  const deadline = (value: string) => new Intl.DateTimeFormat(mn ? "mn-MN" : locale === "zh" ? "zh-CN" : "en-GB", { dateStyle: "long", timeZone: "Asia/Ulaanbaatar" }).format(new Date(`${value}T00:00:00Z`));
  const enabled = Boolean(process.env.DATABASE_URL) && (process.env.NODE_ENV !== "production" || Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY));
  return <>
    <section className="section"><div className="wrap careers-layout"><div className="career-intro"><h2>{cms.careerOpenPositions}</h2>{intro && jobs.length > 0 && <p className="work-option__intro">{intro}</p>}{intro && cms.workSeekersText && <p className="work-option__intro">{cms.workSeekersText}</p>}{jobs.length === 0 ? <p className="work-option__intro">{cms.careerNoPositions}</p> : (
          <ul className="job-list">{jobs.map((job) => {
            const title = pickJob(job.titleMn, job.titleEn), department = pickJob(job.departmentMn, job.departmentEn), location = pickJob(job.locationMn, job.locationEn);
            const summary = pickJob(job.summaryMn, job.summaryEn), description = zhBody(job.descriptionMn, job.descriptionEn, locale);
            const meta = [department, location, d.jobTypes[job.employmentType as keyof typeof d.jobTypes]].filter(Boolean).join(" · ");
            return <li className="job" key={job.id} id={`job-${job.id}`}>
              <h3>{title}</h3>
              <p className="job__meta">{meta}{job.closesOn && <> · {d.applyBy}: {deadline(job.closesOn)}</>}</p>
              {summary && <p>{summary}</p>}
              {description && <details><summary>{d.more}</summary><p className="job__description">{description}</p></details>}
              <a className="link-arrow" href={`${base}?job=${job.id}#apply`}>{d.applyNow}</a>
            </li>;
          })}</ul>
        )}</div><div id="apply"><CareerInterestForm locale={locale} enabled={enabled} defaultJob={wantedJob ?? ""} jobs={jobs.map((job) => ({ id: job.id, title: pickJob(job.titleMn, job.titleEn) }))} /></div></div></section></>;
}
