import { NextResponse } from "next/server";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { getDatabase } from "@/lib/db";
import { auditStatement, jobFields, listJobs } from "@/lib/hr";

// Job postings (HR and owners): the list with how many people applied, and creating one.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

export const GET = apiRoute("admin-jobs-list", async (request: Request) => {
  const authorization = await requireAdmin(request, ["hr"]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  return NextResponse.json({ ok: true, items: await listJobs(db) }, { headers: privateHeaders });
});

export const POST = apiRoute("admin-jobs-create", async (request: Request) => {
  const authorization = await requireAdmin(request, ["hr"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = jobFields.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Enter the job title in Mongolian and English." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const d = parsed.data;
  const id = crypto.randomUUID();
  await db.batch([
    db.prepare(
      `INSERT INTO job_postings (id, title_mn, title_en, department_mn, department_en, location_mn, location_en, summary_mn, summary_en,
         description_mn, description_en, employment_type, status, closes_on, published_at, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULLIF(?, '')::date, CASE WHEN ? = 'open' THEN CURRENT_TIMESTAMP END, ?)`,
    ).bind(id, d.titleMn, d.titleEn, d.departmentMn, d.departmentEn, d.locationMn, d.locationEn, d.summaryMn, d.summaryEn,
      d.descriptionMn, d.descriptionEn, d.employmentType, d.status, d.closesOn, d.status, authorization.email),
    auditStatement(db, authorization.email, "job_created", "job", id, `${d.titleEn} (${d.status})`),
  ]);
  return NextResponse.json({ ok: true, id }, { headers: privateHeaders });
});
