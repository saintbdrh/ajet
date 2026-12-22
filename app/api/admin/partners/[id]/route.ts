import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { revalidatePublicContent } from "@/lib/content-cache";
import { getDatabase } from "@/lib/db";
import { isBuiltInPartner, partnerContentSchema, PARTNER_ID_PATTERN } from "@/lib/partners";
import { listCustomPartners, partnerLogoProblem, writePartner } from "@/lib/partners-store";

// One partner staff added: PUT saves it, DELETE removes it (refused while a blog post names it; the change history keeps a copy).
// Built-in partners (lib/partners.ts) are not changed here.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };
type Context = { params: Promise<{ id: string }> };
const notFound = () => NextResponse.json({ ok: false, error: "Partner not found." }, { status: 404, headers: privateHeaders });

export const PUT = apiRoute("admin-partner-save", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const { id } = await params;
  if (!PARTNER_ID_PATTERN.test(id) || isBuiltInPartner(id)) return notFound();
  const parsed = z.object({ content: partnerContentSchema }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json({ ok: false, error: issue ? `${issue.path.slice(1).join(" › ")}${issue.path.length > 1 ? ": " : ""}${issue.message}` : "Check the partner." }, { status: 400, headers: privateHeaders });
  }
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  if (!await db.prepare("SELECT 1 FROM partners WHERE id = ?").bind(id).first()) return notFound();
  const problem = await partnerLogoProblem(db, parsed.data.content);
  if (problem) return NextResponse.json({ ok: false, error: problem }, { status: 400, headers: privateHeaders });
  await db.transaction((tx) => writePartner(tx, id, parsed.data.content, authorization.email, "partner_saved"));
  revalidatePublicContent();
  revalidatePath("/[locale]", "layout");
  return NextResponse.json({ ok: true, custom: await listCustomPartners(db) }, { headers: privateHeaders });
});

export const DELETE = apiRoute("admin-partner-delete", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const { id } = await params;
  if (!PARTNER_ID_PATTERN.test(id) || isBuiltInPartner(id)) return notFound();
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  if (!await db.prepare("SELECT 1 FROM partners WHERE id = ?").bind(id).first()) return notFound();
  if (await db.prepare("SELECT 1 FROM blog_posts WHERE partner_id = ?").bind(id).first()) {
    return NextResponse.json({ ok: false, error: "A blog post is about this partner. Choose another partner for the post first." }, { status: 409, headers: privateHeaders });
  }
  await db.transaction((tx) => writePartner(tx, id, null, authorization.email, "partner_deleted"));
  revalidatePublicContent();
  revalidatePath("/[locale]", "layout");
  return NextResponse.json({ ok: true, custom: await listCustomPartners(db) }, { headers: privateHeaders });
});
