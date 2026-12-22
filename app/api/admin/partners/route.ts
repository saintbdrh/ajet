import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { revalidatePublicContent } from "@/lib/content-cache";
import { getDatabase } from "@/lib/db";
import { builtInBadge, partnerContentSchema, partnerIdFromName, partners, type PartnerId } from "@/lib/partners";
import { listCustomPartners, partnerExists, partnerLogoProblem, writePartner } from "@/lib/partners-store";

// Partners (owners and content editors, admin Blog screen): GET lists the built-in partners (read-only, lib/partners.ts) and the ones
// staff added; POST adds one. A blog post can then name its partner, which puts it in the home page's Partners section with the logo.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

export const GET = apiRoute("admin-partners-read", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const builtIn = (Object.keys(partners) as PartnerId[]).map(builtInBadge);
  return NextResponse.json({ ok: true, builtIn, custom: await listCustomPartners(db) }, { headers: privateHeaders });
});

export const POST = apiRoute("admin-partners-create", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = z.object({ content: partnerContentSchema }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json({ ok: false, error: issue ? `${issue.path.slice(1).join(" › ")}${issue.path.length > 1 ? ": " : ""}${issue.message}` : "Check the partner." }, { status: 400, headers: privateHeaders });
  }
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const problem = await partnerLogoProblem(db, parsed.data.content);
  if (problem) return NextResponse.json({ ok: false, error: problem }, { status: 400, headers: privateHeaders });
  // An id from the name; a second partner with the same name gets a number.
  const base = partnerIdFromName(parsed.data.content.name);
  let id = base;
  for (let n = 2; await partnerExists(db, id); n += 1) id = `${base.slice(0, 36)}-${n}`;
  await db.transaction((tx) => writePartner(tx, id, parsed.data.content, authorization.email, "partner_created"));
  revalidatePublicContent();
  revalidatePath("/[locale]", "layout");
  return NextResponse.json({ ok: true, id, custom: await listCustomPartners(db) }, { headers: privateHeaders });
});
