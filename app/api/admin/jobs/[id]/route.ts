import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { getDatabase } from "@/lib/db";
import { auditStatement, jobFields } from "@/lib/hr";

// One job posting: edit it (including opening and closing it), or delete a draft nobody has applied to.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };
type Context = { params: Promise<{ id: string }> };
const idSchema = z.string().uuid();

export const PATCH = apiRoute("admin-job-update", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["hr"]);
  if (isAdminResponse(authorization)) return authorization;
  const id = idSchema.safeParse((await params).id);
  const parsed = jobFields.safeParse(await request.json().catch(() => null));
  if (!id.success || !parsed.success) return NextResponse.json({ ok: false, error: "Check the job details." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const d = parsed.data;
  const result = await db.prepare(
    `UPDATE job_postings SET title_mn = ?, title_en = ?, department_mn = ?, department_en = ?, location_mn = ?, location_en = ?,
       summary_mn = ?, summary_en = ?, description_mn = ?, description_en = ?, employment_type = ?, status = ?, closes_on = NULLIF(?, '')::date,
       published_at = CASE WHEN ? = 'open' THEN COALESCE(published_at, CURRENT_TIMESTAMP) ELSE published_at END, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
  ).bind(d.titleMn, d.titleEn, d.departmentMn, d.departmentEn, d.locationMn, d.locationEn, d.summaryMn, d.summaryEn,
    d.descriptionMn, d.descriptionEn, d.employmentType, d.status, d.closesOn, d.status, id.data).run();
  if (!result.meta.changes) return NextResponse.json({ ok: false, error: "Job not found." }, { status: 404, headers: privateHeaders });
  await auditStatement(db, authorization.email, "job_updated", "job", id.data, `${d.titleEn} (${d.status})`).run();
  return NextResponse.json({ ok: true }, { headers: privateHeaders });
});

export const DELETE = apiRoute("admin-job-delete", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["hr"]);
  if (isAdminResponse(authorization)) return authorization;
  const id = idSchema.safeParse((await params).id);
  if (!id.success) return NextResponse.json({ ok: false, error: "Job not found." }, { status: 404, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const job = await db.prepare("SELECT status, title_en, (SELECT count(*)::int FROM career_interests WHERE job_id = job_postings.id) AS applications FROM job_postings WHERE id = ?")
    .bind(id.data).first<{ status: string; title_en: string; applications: number }>();
  if (!job) return NextResponse.json({ ok: false, error: "Job not found." }, { status: 404, headers: privateHeaders });
  // Only a draft nobody applied to can disappear; anything else is closed instead, so applications keep their context.
  if (job.status !== "draft" || job.applications > 0) return NextResponse.json({ ok: false, error: "Only a draft with no applications can be deleted. Close this posting instead." }, { status: 409, headers: privateHeaders });
  await db.batch([
    db.prepare("DELETE FROM job_postings WHERE id = ?").bind(id.data),
    auditStatement(db, authorization.email, "job_deleted", "job", id.data, job.title_en),
  ]);
  return NextResponse.json({ ok: true }, { headers: privateHeaders });
});
