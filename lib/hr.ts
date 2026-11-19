// Human resources (server only): job postings, applications and staff records. The shared rules are in lib/hr-shared.ts.
import { z } from "zod";
import type { Database } from "@/lib/db";
import { applicationStatuses, employmentTypes, jobStatuses } from "@/lib/hr-shared";

export const ulaanbaatarToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ulaanbaatar" });

const optionalDate = z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)])
  .refine((value) => value === "" || !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), "Not a real date.");
const text = (max: number) => z.string().trim().max(max).default("");

/** What HR enters for a job posting. */
export const jobFields = z.object({
  titleMn: z.string().trim().min(1).max(120), titleEn: z.string().trim().min(1).max(120),
  departmentMn: text(120), departmentEn: text(120), locationMn: text(120), locationEn: text(120),
  summaryMn: text(600), summaryEn: text(600), descriptionMn: text(8000), descriptionEn: text(8000),
  employmentType: z.enum(employmentTypes).default("full_time"),
  status: z.enum(jobStatuses).default("draft"),
  closesOn: optionalDate.default(""),
});
export type JobFields = z.infer<typeof jobFields>;

/** What HR enters for a staff member. */
export const staffFields = z.object({
  fullName: z.string().trim().min(1).max(120), roleTitle: text(120), phone: text(40), email: text(254),
  startedOn: optionalDate.default(""), endedOn: optionalDate.default(""),
  licenceName: text(160), licenceExpiresOn: optionalDate.default(""), notes: text(4000),
}).refine((value) => !value.startedOn || !value.endedOn || value.endedOn >= value.startedOn, { path: ["endedOn"], message: "The end date is before the start date." });
export type StaffFields = z.infer<typeof staffFields>;

/** HR changes an application's status and notes. */
export const applicationUpdate = z.object({ status: z.enum(applicationStatuses), hrNotes: text(4000) });

const day = (column: string) => `to_char(${column}, 'YYYY-MM-DD')`;

export type Job = {
  id: string; titleMn: string; titleEn: string; departmentMn: string; departmentEn: string; locationMn: string; locationEn: string;
  summaryMn: string; summaryEn: string; descriptionMn: string; descriptionEn: string;
  employmentType: string; status: string; closesOn: string | null; publishedAt: string | null; createdAt: string; updatedAt: string; applications: number;
};
type JobRow = {
  id: string; title_mn: string; title_en: string; department_mn: string; department_en: string; location_mn: string; location_en: string;
  summary_mn: string; summary_en: string; description_mn: string; description_en: string;
  employment_type: string; status: string; closes_on: string | null; published_at: string | null; created_at: string; updated_at: string; applications: number;
};
const jobSelect = `SELECT id, title_mn, title_en, department_mn, department_en, location_mn, location_en, summary_mn, summary_en, description_mn, description_en,
  employment_type, status, ${day("closes_on")} AS closes_on, published_at, created_at, updated_at,
  (SELECT count(*)::int FROM career_interests c WHERE c.job_id = job_postings.id) AS applications FROM job_postings`;
const toJob = (row: JobRow): Job => ({
  id: row.id, titleMn: row.title_mn, titleEn: row.title_en, departmentMn: row.department_mn, departmentEn: row.department_en,
  locationMn: row.location_mn, locationEn: row.location_en, summaryMn: row.summary_mn, summaryEn: row.summary_en,
  descriptionMn: row.description_mn, descriptionEn: row.description_en, employmentType: row.employment_type, status: row.status,
  closesOn: row.closes_on, publishedAt: row.published_at, createdAt: row.created_at, updatedAt: row.updated_at, applications: row.applications,
});

/** Every posting, newest first (admin). */
export async function listJobs(db: Database): Promise<Job[]> {
  return (await db.prepare(`${jobSelect} ORDER BY created_at DESC LIMIT 200`).all<JobRow>()).results.map(toJob);
}

/** The postings a visitor can see and apply to today. */
export async function getOpenJobs(db: Database): Promise<Job[]> {
  const result = await db.prepare(`${jobSelect} WHERE status = 'open' AND (closes_on IS NULL OR closes_on >= ?::date) ORDER BY published_at DESC NULLS LAST, created_at DESC LIMIT 50`)
    .bind(ulaanbaatarToday()).all<JobRow>();
  return result.results.map(toJob);
}

export type Application = {
  id: string; locale: string; fullName: string; email: string; phone: string; area: number; experience: string;
  status: string; hrNotes: string; jobId: string | null; jobTitle: string | null; hasCv: boolean; cvName: string | null; createdAt: string; updatedAt: string;
};
type ApplicationRow = {
  id: string; locale: string; full_name: string; email: string; phone: string; area: number; experience: string; status: string; hr_notes: string;
  job_id: string | null; job_title: string | null; cv_name: string | null; created_at: string; updated_at: string;
};
const toApplication = (row: ApplicationRow): Application => ({
  id: row.id, locale: row.locale, fullName: row.full_name, email: row.email, phone: row.phone, area: row.area, experience: row.experience,
  status: row.status, hrNotes: row.hr_notes, jobId: row.job_id, jobTitle: row.job_title, hasCv: row.cv_name !== null, cvName: row.cv_name,
  createdAt: row.created_at, updatedAt: row.updated_at,
});

/** Applications newest first; filter by status, posting (a posting id, or "general" for none) and a search of name, email and phone. */
export async function listApplications(db: Database, filter: { status?: string; job?: string; search?: string } = {}): Promise<Application[]> {
  const where: string[] = [];
  const values: unknown[] = [];
  if (filter.status && (applicationStatuses as readonly string[]).includes(filter.status)) { where.push("c.status = ?"); values.push(filter.status); }
  if (filter.job === "general") where.push("c.job_id IS NULL");
  else if (filter.job && /^[0-9a-f-]{36}$/i.test(filter.job)) { where.push("c.job_id = ?::uuid"); values.push(filter.job); }
  const term = (filter.search ?? "").trim().toLowerCase().replace(/[%_\\]/g, "").slice(0, 80);
  if (term) { where.push("(lower(c.full_name) LIKE ? OR lower(c.email) LIKE ? OR c.phone LIKE ?)"); values.push(`%${term}%`, `%${term}%`, `%${term}%`); }
  const result = await db.prepare(
    `SELECT c.id, c.locale, c.full_name, c.email, c.phone, c.area, c.experience, c.status, c.hr_notes, c.job_id,
            coalesce(j.title_mn, '') AS job_title, f.filename AS cv_name, c.created_at, c.updated_at
     FROM career_interests c
     LEFT JOIN job_postings j ON j.id = c.job_id
     LEFT JOIN career_files f ON f.interest_id = c.id
     ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
     ORDER BY c.created_at DESC, c.id LIMIT 300`,
  ).bind(...values).all<ApplicationRow>();
  return result.results.map((row) => toApplication({ ...row, job_title: row.job_id ? row.job_title : null }));
}

export type StaffMember = {
  id: string; fullName: string; roleTitle: string; phone: string; email: string; startedOn: string | null; endedOn: string | null;
  licenceName: string; licenceExpiresOn: string | null; notes: string; active: boolean;
};
type StaffRow = {
  id: string; full_name: string; role_title: string; phone: string; email: string; started_on: string | null; ended_on: string | null;
  licence_name: string; licence_expires_on: string | null; notes: string;
};
const staffSelect = `SELECT id, full_name, role_title, phone, email, ${day("started_on")} AS started_on, ${day("ended_on")} AS ended_on,
  licence_name, ${day("licence_expires_on")} AS licence_expires_on, notes FROM staff_members`;
const toStaff = (row: StaffRow): StaffMember => ({
  id: row.id, fullName: row.full_name, roleTitle: row.role_title, phone: row.phone, email: row.email, startedOn: row.started_on, endedOn: row.ended_on,
  licenceName: row.licence_name, licenceExpiresOn: row.licence_expires_on, notes: row.notes, active: row.ended_on === null || row.ended_on >= ulaanbaatarToday(),
});

/** Current staff first, then the nearest licence expiry, then name. */
export async function listStaff(db: Database): Promise<StaffMember[]> {
  const members = (await db.prepare(`${staffSelect} ORDER BY lower(full_name) LIMIT 500`).all<StaffRow>()).results.map(toStaff);
  return members.sort((a, b) => Number(b.active) - Number(a.active) || (a.licenceExpiresOn ?? "9999").localeCompare(b.licenceExpiresOn ?? "9999") || a.fullName.localeCompare(b.fullName));
}

/** One line in the admin audit log (who did what to which record). */
export function auditStatement(db: Database, actor: string, action: string, entity: string, entityId: string, detail: string) {
  return db.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, ?, ?, ?, ?)").bind(actor, action, entity, entityId, detail.slice(0, 500));
}
