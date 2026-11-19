"use client";

import { Fragment, useCallback, useEffect, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/i18n";
import EmailComposer from "@/components/EmailComposer";
import type { Application, Job, StaffMember } from "@/lib/hr";
import { applicationStatuses, daysUntil, employmentTypes, jobStatuses, licenceNeedsAttention } from "@/lib/hr-shared";

// Хүний нөөц (HR): applications (with private CVs and a status flow), job postings shown on the Careers page, and staff records.
// HR and owners only.

const words = {
  mn: {
    title: "Хүний нөөц", intro: "Ажлын зар оруулах, ажил горилогчдын хүсэлтийг хянах, ажилтнуудын бүртгэл хөтлөх.",
    tabs: { applications: "Хүсэлтүүд", jobs: "Ажлын зар", staff: "Ажилтнууд" },
    loading: "Ачаалж байна…", save: "Хадгалах", saving: "Хадгалж байна…", cancel: "Болих", close: "Хаах", saved: "Хадгаллаа.", remove: "Устгах", edit: "Засах", add: "Нэмэх", none: "алга", privacy: "Зөвхөн Хүний нөөц болон эзэмшигч харна.",
    search: "Нэр, и-мэйл, утсаар хайх", allStatuses: "Бүх төлөв", allJobs: "Бүх зар", generalInterest: "Ерөнхий сонирхол",
    statuses: { new: "Шинэ", reviewing: "Хянаж байна", interview: "Ярилцлага", offer: "Санал тавьсан", hired: "Авсан", rejected: "Татгалзсан" } as Record<string, string>,
    name: "Нэр", contact: "Холбоо барих", position: "Ажлын байр", status: "Төлөв", sent: "Илгээсэн", cv: "CV", downloadCv: "CV татах", noCv: "—", notes: "Дотоод тэмдэглэл", experience: "Туршлага",
    eraseApplication: "Хүсэлтийг CV-тэй нь устгах", eraseConfirm: "Энэ хүсэлт болон CV-г бүр мөсөн устгах уу? Буцаах боломжгүй.", erased: "Устгалаа.", noApplications: "Хүсэлт алга.",
    newJob: "Шинэ ажлын зар", titleMn: "Нэр (монгол)", titleEn: "Нэр (англи)", departmentMn: "Хэлтэс (монгол)", departmentEn: "Хэлтэс (англи)", locationMn: "Байршил (монгол)", locationEn: "Байршил (англи)",
    summaryMn: "Товч (монгол)", summaryEn: "Товч (англи)", descriptionMn: "Дэлгэрэнгүй (монгол)", descriptionEn: "Дэлгэрэнгүй (англи)", type: "Ажлын төрөл", closes: "Өргөдлийн сүүлийн өдөр (заавал биш)",
    jobStatuses: { draft: "Ноорог (харагдахгүй)", open: "Нээлттэй (сайт дээр харагдана)", closed: "Хаасан" } as Record<string, string>,
    jobTypes: { full_time: "Бүтэн цаг", part_time: "Хагас цаг", contract: "Гэрээт", internship: "Дадлага" } as Record<string, string>,
    applications: "хүсэлт", deleteJob: "Ноорог устгах", noJobs: "Ажлын зар алга. «Шинэ ажлын зар» дарж эхлээрэй.", jobHelp: "Нээлттэй зар Ажлын байр хуудсанд шууд гарна. Хаасан эсвэл ноорог зар харагдахгүй; хүсэлтүүд хадгалагдана.",
    newStaff: "Ажилтан нэмэх", fullName: "Овог нэр", roleTitle: "Албан тушаал", phone: "Утас", email: "И-мэйл", startedOn: "Ажилд орсон өдөр", endedOn: "Ажлаас гарсан өдөр", licenceName: "Үнэмлэх, зөвшөөрөл", licenceExpiresOn: "Дуусах хугацаа",
    staffNotes: "Тэмдэглэл", former: "Ажлаас гарсан", expired: "дууссан", expiresIn: "өдрийн дараа дуусна", noStaff: "Ажилтан алга.", eraseStaff: "Бүртгэлийг устгах", eraseStaffConfirm: "Энэ ажилтны бүртгэлийг бүр мөсөн устгах уу?",
  },
  en: {
    title: "Human resources", intro: "Post jobs, review applications, and keep a record of your staff.",
    tabs: { applications: "Applications", jobs: "Job postings", staff: "Staff" },
    loading: "Loading…", save: "Save", saving: "Saving…", cancel: "Cancel", close: "Close", saved: "Saved.", remove: "Delete", edit: "Edit", add: "Add", none: "none", privacy: "Only HR and owners can see this.",
    search: "Search by name, email or phone", allStatuses: "All statuses", allJobs: "All postings", generalInterest: "General interest",
    statuses: { new: "New", reviewing: "Reviewing", interview: "Interview", offer: "Offer made", hired: "Hired", rejected: "Rejected" } as Record<string, string>,
    name: "Name", contact: "Contact", position: "Position", status: "Status", sent: "Sent", cv: "CV", downloadCv: "Download CV", noCv: "—", notes: "Internal notes", experience: "Experience",
    eraseApplication: "Erase this application and its CV", eraseConfirm: "Permanently erase this application and its CV? This cannot be undone.", erased: "Erased.", noApplications: "No applications.",
    newJob: "New job posting", titleMn: "Title (Mongolian)", titleEn: "Title (English)", departmentMn: "Department (Mongolian)", departmentEn: "Department (English)", locationMn: "Location (Mongolian)", locationEn: "Location (English)",
    summaryMn: "Short summary (Mongolian)", summaryEn: "Short summary (English)", descriptionMn: "Full description (Mongolian)", descriptionEn: "Full description (English)", type: "Type of work", closes: "Apply by (optional)",
    jobStatuses: { draft: "Draft (not shown)", open: "Open (shown on the site)", closed: "Closed" } as Record<string, string>,
    jobTypes: { full_time: "Full-time", part_time: "Part-time", contract: "Contract", internship: "Internship" } as Record<string, string>,
    applications: "applications", deleteJob: "Delete this draft", noJobs: "No job postings yet. Press “New job posting” to start.", jobHelp: "An open posting appears on the Careers page at once. Closed or draft postings are hidden; applications are kept.",
    newStaff: "Add a staff member", fullName: "Full name", roleTitle: "Role", phone: "Phone", email: "Email", startedOn: "Started", endedOn: "Left", licenceName: "Licence or permit", licenceExpiresOn: "Expires",
    staffNotes: "Notes", former: "Left", expired: "expired", expiresIn: "days left", noStaff: "No staff yet.", eraseStaff: "Erase this record", eraseStaffConfirm: "Permanently erase this staff record?",
  },
};

type Json = { ok?: boolean; error?: string };
async function call<T>(url: string, init?: RequestInit): Promise<T & Json> {
  const response = await fetch(url, { ...init, headers: { "content-type": "application/json", ...init?.headers } });
  const value = await response.json().catch(() => null) as (T & Json) | null;
  if (!response.ok || !value?.ok) throw new Error(value?.error ?? "Request failed.");
  return value;
}
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ulaanbaatar" });
type View = "applications" | "jobs" | "staff";

type JobDraft = {
  id?: string; titleMn: string; titleEn: string; departmentMn: string; departmentEn: string; locationMn: string; locationEn: string;
  summaryMn: string; summaryEn: string; descriptionMn: string; descriptionEn: string; employmentType: string; status: string; closesOn: string;
};
const blankJob: JobDraft = { titleMn: "", titleEn: "", departmentMn: "", departmentEn: "", locationMn: "", locationEn: "", summaryMn: "", summaryEn: "", descriptionMn: "", descriptionEn: "", employmentType: "full_time", status: "draft", closesOn: "" };
type StaffDraft = { id?: string; fullName: string; roleTitle: string; phone: string; email: string; startedOn: string; endedOn: string; licenceName: string; licenceExpiresOn: string; notes: string };
const blankStaff: StaffDraft = { fullName: "", roleTitle: "", phone: "", email: "", startedOn: "", endedOn: "", licenceName: "", licenceExpiresOn: "", notes: "" };

export default function HrAdmin({ locale }: { locale: Locale }) {
  const w = words[locale];
  const [view, setView] = useState<View>("applications");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const [applications, setApplications] = useState<Application[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [filter, setFilter] = useState({ status: "", job: "", q: "" });
  const [openId, setOpenId] = useState<string | null>(null);
  const [review, setReview] = useState({ status: "new", hrNotes: "" });
  const [jobDraft, setJobDraft] = useState<JobDraft | null>(null);
  const [staffDraft, setStaffDraft] = useState<StaffDraft | null>(null);

  const fail = (cause: unknown) => setError(cause instanceof Error ? cause.message : String(cause));

  const loadJobs = useCallback(async () => { try { setJobs((await call<{ items: Job[] }>("/api/admin/jobs")).items); } catch (cause) { fail(cause); } }, []);
  const loadStaff = useCallback(async () => { try { setStaff((await call<{ items: StaffMember[] }>("/api/admin/staff")).items); } catch (cause) { fail(cause); } }, []);
  const loadApplications = useCallback(async (next: { status: string; job: string; q: string }) => {
    try {
      const query = new URLSearchParams({ status: next.status, job: next.job, q: next.q });
      setApplications((await call<{ items: Application[] }>(`/api/admin/applications?${query}`)).items); setError("");
    } catch (cause) { fail(cause); } finally { setLoading(false); }
  }, []);

  // The postings are needed by the application filter too; applications follow the filters (after a short pause).
  useEffect(() => {
    // First load: state is set from the promise callbacks, not synchronously in the effect.
    let current = true;
    call<{ items: Job[] }>("/api/admin/jobs").then((data) => { if (current) setJobs(data.items); }).catch((cause: unknown) => { if (current) fail(cause); });
    call<{ items: StaffMember[] }>("/api/admin/staff").then((data) => { if (current) setStaff(data.items); }).catch((cause: unknown) => { if (current) fail(cause); });
    return () => { current = false; };
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => { void loadApplications(filter); }, filter.q ? 250 : 0);
    return () => clearTimeout(timer);
  }, [filter, loadApplications]);

  const day = (value: string | null) => value ? new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : "en-GB", { dateStyle: "medium", timeZone: "Asia/Ulaanbaatar" }).format(new Date(value.length === 10 ? `${value}T00:00:00Z` : value)) : "—";

  async function run(action: () => Promise<void>, done = w.saved) {
    setBusy(true); setError(""); setNotice("");
    try { await action(); setNotice(done); } catch (cause) { fail(cause); } finally { setBusy(false); }
  }

  const openApplication = (item: Application) => { setOpenId(openId === item.id ? null : item.id); setReview({ status: item.status, hrNotes: item.hrNotes }); setNotice(""); };
  const saveApplication = (id: string) => run(async () => { await call(`/api/admin/applications/${id}`, { method: "PATCH", body: JSON.stringify(review) }); await loadApplications(filter); });
  const eraseApplication = (id: string) => { if (!window.confirm(w.eraseConfirm)) return; void run(async () => { await call(`/api/admin/applications/${id}?confirm=erase`, { method: "DELETE" }); setOpenId(null); await loadApplications(filter); await loadJobs(); }, w.erased); };

  function submitJob(event: FormEvent) {
    event.preventDefault();
    if (!jobDraft) return;
    const { id, ...body } = jobDraft;
    void run(async () => {
      await call(id ? `/api/admin/jobs/${id}` : "/api/admin/jobs", { method: id ? "PATCH" : "POST", body: JSON.stringify(body) });
      setJobDraft(null); await loadJobs();
    });
  }
  const deleteJob = (id: string) => run(async () => { await call(`/api/admin/jobs/${id}`, { method: "DELETE" }); setJobDraft(null); await loadJobs(); }, w.erased);

  function submitStaff(event: FormEvent) {
    event.preventDefault();
    if (!staffDraft) return;
    const { id, ...body } = staffDraft;
    void run(async () => {
      await call(id ? `/api/admin/staff/${id}` : "/api/admin/staff", { method: id ? "PATCH" : "POST", body: JSON.stringify(body) });
      setStaffDraft(null); await loadStaff();
    });
  }
  const eraseStaff = (id: string) => { if (!window.confirm(w.eraseStaffConfirm)) return; void run(async () => { await call(`/api/admin/staff/${id}?confirm=erase`, { method: "DELETE" }); setStaffDraft(null); await loadStaff(); }, w.erased); };

  const jobField = (key: keyof JobDraft, label: string, props: { multiline?: boolean; max?: number; type?: string } = {}) => jobDraft && (
    <label className={props.multiline ? "concierge-full" : undefined}>{label}
      {props.multiline
        ? <textarea rows={5} maxLength={props.max} value={String(jobDraft[key] ?? "")} onChange={(event) => setJobDraft({ ...jobDraft, [key]: event.target.value })} />
        : <input type={props.type ?? "text"} maxLength={props.max} value={String(jobDraft[key] ?? "")} onChange={(event) => setJobDraft({ ...jobDraft, [key]: event.target.value })} />}
    </label>
  );
  const staffField = (key: keyof StaffDraft, label: string, type = "text", max = 160) => staffDraft && (
    <label>{label}<input type={type} maxLength={max} value={String(staffDraft[key] ?? "")} onChange={(event) => setStaffDraft({ ...staffDraft, [key]: event.target.value })} /></label>
  );

  return (
    <section className="admin-panel admin-users">
      <div className="admin-panel-heading"><div><h2>{w.title}</h2><p>{w.intro}</p><p><small>{w.privacy}</small></p></div></div>
      <div role="tablist" className="admin-subtabs" aria-label={w.title}>
        {(["applications", "jobs", "staff"] as const).map((item) => <button key={item} type="button" role="tab" aria-selected={view === item} className={view === item ? "btn" : "admin-link"} onClick={() => { setView(item); setNotice(""); setError(""); }}>{w.tabs[item]}</button>)}
      </div>
      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {notice && <p className="admin-alert success" role="status">{notice}</p>}

      {view === "applications" && (
        <>
          <div className="admin-form">
            <input type="search" placeholder={w.search} aria-label={w.search} value={filter.q} onChange={(event) => setFilter({ ...filter, q: event.target.value })} />
            <select aria-label={w.status} value={filter.status} onChange={(event) => setFilter({ ...filter, status: event.target.value })}>
              <option value="">{w.allStatuses}</option>{applicationStatuses.map((status) => <option key={status} value={status}>{w.statuses[status]}</option>)}
            </select>
            <select aria-label={w.position} value={filter.job} onChange={(event) => setFilter({ ...filter, job: event.target.value })}>
              <option value="">{w.allJobs}</option><option value="general">{w.generalInterest}</option>{jobs.map((job) => <option key={job.id} value={job.id}>{locale === "mn" ? job.titleMn : job.titleEn}</option>)}
            </select>
          </div>
          {loading ? <div className="admin-empty">{w.loading}</div> : applications.length === 0 ? <div className="admin-empty">{w.noApplications}</div> : (
            <div className="admin-table-wrap"><table className="admin-table">
              <thead><tr><th>{w.name}</th><th>{w.position}</th><th>{w.status}</th><th>{w.sent}</th><th>{w.cv}</th></tr></thead>
              <tbody>{applications.map((item) => (
                <Fragment key={item.id}>
                  <tr>
                    <td data-label={w.name}><button type="button" className="admin-link" onClick={() => openApplication(item)}><strong>{item.fullName}</strong></button><small>{item.email}{item.phone && ` · ${item.phone}`}</small></td>
                    <td data-label={w.position}>{item.jobTitle ?? w.generalInterest}</td>
                    <td data-label={w.status}><span className="admin-state">{w.statuses[item.status]}</span></td>
                    <td data-label={w.sent}>{day(item.createdAt)}</td>
                    <td data-label={w.cv}>{item.hasCv ? <a className="admin-link" href={`/api/admin/applications/${item.id}/cv`}>{w.downloadCv}</a> : w.noCv}</td>
                  </tr>
                  {openId === item.id && (
                    <tr><td colSpan={5}>
                      {item.experience && <p><strong>{w.experience}:</strong> {item.experience}</p>}
                      <div className="admin-form">
                        <label>{w.status}<select value={review.status} onChange={(event) => setReview({ ...review, status: event.target.value })}>{applicationStatuses.map((status) => <option key={status} value={status}>{w.statuses[status]}</option>)}</select></label>
                        <label className="concierge-full">{w.notes}<textarea rows={3} maxLength={4000} value={review.hrNotes} onChange={(event) => setReview({ ...review, hrNotes: event.target.value })} /></label>
                        <button className="btn" type="button" disabled={busy} onClick={() => void saveApplication(item.id)}>{busy ? w.saving : w.save}</button>
                        <button className="admin-link" type="button" onClick={() => setOpenId(null)}>{w.close}</button>
                        <button className="admin-link" type="button" disabled={busy} onClick={() => eraseApplication(item.id)}>{w.eraseApplication}</button>
                      </div>
                      {item.email && <EmailComposer kind="application" id={item.id} locale={locale} />}
                    </td></tr>
                  )}
                </Fragment>
              ))}</tbody>
            </table></div>
          )}
        </>
      )}

      {view === "jobs" && (
        jobDraft ? (
          <form className="admin-form" onSubmit={submitJob}>
            {jobField("titleMn", w.titleMn, { max: 120 })}{jobField("titleEn", w.titleEn, { max: 120 })}
            {jobField("departmentMn", w.departmentMn, { max: 120 })}{jobField("departmentEn", w.departmentEn, { max: 120 })}
            {jobField("locationMn", w.locationMn, { max: 120 })}{jobField("locationEn", w.locationEn, { max: 120 })}
            {jobField("summaryMn", w.summaryMn, { multiline: true, max: 600 })}{jobField("summaryEn", w.summaryEn, { multiline: true, max: 600 })}
            {jobField("descriptionMn", w.descriptionMn, { multiline: true, max: 8000 })}{jobField("descriptionEn", w.descriptionEn, { multiline: true, max: 8000 })}
            <label>{w.type}<select value={jobDraft.employmentType} onChange={(event) => setJobDraft({ ...jobDraft, employmentType: event.target.value })}>{employmentTypes.map((type) => <option key={type} value={type}>{w.jobTypes[type]}</option>)}</select></label>
            <label>{w.status}<select value={jobDraft.status} onChange={(event) => setJobDraft({ ...jobDraft, status: event.target.value })}>{jobStatuses.map((status) => <option key={status} value={status}>{w.jobStatuses[status]}</option>)}</select></label>
            {jobField("closesOn", w.closes, { type: "date" })}
            <p className="concierge-full"><small>{w.jobHelp}</small></p>
            <button className="btn" type="submit" disabled={busy}>{busy ? w.saving : w.save}</button>
            <button className="admin-link" type="button" onClick={() => setJobDraft(null)}>{w.cancel}</button>
            {jobDraft.id && jobDraft.status === "draft" && <button className="admin-link" type="button" disabled={busy} onClick={() => void deleteJob(jobDraft.id!)}>{w.deleteJob}</button>}
          </form>
        ) : (
          <>
            <button className="btn" type="button" onClick={() => { setJobDraft({ ...blankJob }); setNotice(""); }}>{w.newJob}</button>
            {jobs.length === 0 ? <div className="admin-empty">{w.noJobs}</div> : (
              <div className="admin-table-wrap"><table className="admin-table"><tbody>{jobs.map((job) => (
                <tr key={job.id}>
                  <td data-label={w.position}><strong>{locale === "mn" ? job.titleMn : job.titleEn}</strong><small>{w.jobTypes[job.employmentType]}{job.closesOn && ` · ${w.closes.split(" (")[0]}: ${day(job.closesOn)}`}</small></td>
                  <td data-label={w.status}><span className="admin-state">{w.jobStatuses[job.status]}</span></td>
                  <td data-label={w.applications}>{job.applications} {w.applications}</td>
                  <td><button type="button" className="admin-link" onClick={() => { setNotice(""); setJobDraft({ id: job.id, titleMn: job.titleMn, titleEn: job.titleEn, departmentMn: job.departmentMn, departmentEn: job.departmentEn, locationMn: job.locationMn, locationEn: job.locationEn, summaryMn: job.summaryMn, summaryEn: job.summaryEn, descriptionMn: job.descriptionMn, descriptionEn: job.descriptionEn, employmentType: job.employmentType, status: job.status, closesOn: job.closesOn ?? "" }); }}>{w.edit}</button></td>
                </tr>
              ))}</tbody></table></div>
            )}
          </>
        )
      )}

      {view === "staff" && (
        staffDraft ? (
          <form className="admin-form" onSubmit={submitStaff}>
            {staffField("fullName", w.fullName, "text", 120)}{staffField("roleTitle", w.roleTitle, "text", 120)}
            {staffField("phone", w.phone, "tel", 40)}{staffField("email", w.email, "email", 254)}
            {staffField("startedOn", w.startedOn, "date")}{staffField("endedOn", w.endedOn, "date")}
            {staffField("licenceName", w.licenceName)}{staffField("licenceExpiresOn", w.licenceExpiresOn, "date")}
            <label className="concierge-full">{w.staffNotes}<textarea rows={3} maxLength={4000} value={staffDraft.notes} onChange={(event) => setStaffDraft({ ...staffDraft, notes: event.target.value })} /></label>
            <button className="btn" type="submit" disabled={busy}>{busy ? w.saving : w.save}</button>
            <button className="admin-link" type="button" onClick={() => setStaffDraft(null)}>{w.cancel}</button>
            {staffDraft.id && <button className="admin-link" type="button" disabled={busy} onClick={() => eraseStaff(staffDraft.id!)}>{w.eraseStaff}</button>}
          </form>
        ) : (
          <>
            <button className="btn" type="button" onClick={() => { setStaffDraft({ ...blankStaff }); setNotice(""); }}>{w.newStaff}</button>
            {staff.length === 0 ? <div className="admin-empty">{w.noStaff}</div> : (
              <div className="admin-table-wrap"><table className="admin-table"><tbody>{staff.map((person) => {
                const left = daysUntil(person.licenceExpiresOn, today());
                const attention = licenceNeedsAttention(person.licenceExpiresOn, today());
                return (
                  <tr key={person.id}>
                    <td data-label={w.name}><strong>{person.fullName}</strong>{!person.active && <small> · {w.former}</small>}<small>{person.roleTitle}</small></td>
                    <td data-label={w.contact}>{person.phone || "—"}{person.email && <small>{person.email}</small>}</td>
                    <td data-label={w.licenceName}>{person.licenceName || "—"}{person.licenceExpiresOn && <small style={attention ? { fontWeight: 700 } : undefined}>{day(person.licenceExpiresOn)}{left !== null && (left < 0 ? ` · ${w.expired}` : left <= 60 ? ` · ${left} ${w.expiresIn}` : "")}</small>}</td>
                    <td><button type="button" className="admin-link" onClick={() => { setNotice(""); setStaffDraft({ id: person.id, fullName: person.fullName, roleTitle: person.roleTitle, phone: person.phone, email: person.email, startedOn: person.startedOn ?? "", endedOn: person.endedOn ?? "", licenceName: person.licenceName, licenceExpiresOn: person.licenceExpiresOn ?? "", notes: person.notes }); }}>{w.edit}</button></td>
                  </tr>
                );
              })}</tbody></table></div>
            )}
          </>
        )
      )}
    </section>
  );
}
