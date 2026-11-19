import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { getDatabase } from "@/lib/db";
import { auditStatement } from "@/lib/hr";
import { safeFilename } from "@/lib/hr-shared";

// Download an applicant's CV (HR and owners only). The file is private: it is never in the public bucket, and each download is logged.
export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export const GET = apiRoute("admin-application-cv", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["hr"]);
  if (isAdminResponse(authorization)) return authorization;
  const id = z.string().uuid().safeParse((await params).id);
  const notFound = () => NextResponse.json({ ok: false, error: "No CV for this application." }, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  if (!id.success) return notFound();
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: { "Cache-Control": "private, no-store" } });
  const file = await db.prepare("SELECT filename, data FROM career_files WHERE interest_id = ?").bind(id.data).first<{ filename: string; data: Buffer | Uint8Array }>();
  if (!file) return notFound();
  await auditStatement(db, authorization.email, "application_cv_downloaded", "application", id.data, "CV downloaded").run();
  return new NextResponse(new Uint8Array(file.data), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${safeFilename(file.filename)}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store, max-age=0",
    },
  });
});
