import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { revalidatePublicContent } from "@/lib/content-cache";
import { getDatabase } from "@/lib/db";
import { isItemId, isLayoutScope, type LayoutScope } from "@/lib/layout-order";
import { writeLayout } from "@/lib/layout-store";

// The order of cards and sections, published from the on-site editor (content editors and owners).
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

const bodySchema = z.object({
  // Scope -> the item ids in their new order. Only known lists and plain ids are accepted.
  lists: z.record(z.string(), z.array(z.string()).max(30)).refine((lists) => Object.keys(lists).length > 0 && Object.keys(lists).length <= 10),
});

export const PUT = apiRoute("admin-layout-save", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Send the lists to arrange." }, { status: 400, headers: privateHeaders });

  const lists: Array<[LayoutScope, string[]]> = [];
  for (const [scope, ids] of Object.entries(parsed.data.lists)) {
    if (!isLayoutScope(scope) || !ids.every(isItemId) || new Set(ids).size !== ids.length) {
      return NextResponse.json({ ok: false, error: "That list cannot be arranged." }, { status: 400, headers: privateHeaders });
    }
    lists.push([scope, ids]);
  }
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });

  // Each list is one change in the content history (restorable from the website editor) and one line in the audit log.
  await db.transaction(async (tx) => {
    for (const [scope, ids] of lists) await writeLayout(tx, scope, { order: ids }, authorization.email, "layout_order_saved");
  });
  revalidatePublicContent();
  revalidatePath("/[locale]", "page");
  return NextResponse.json({ ok: true, lists: lists.length }, { headers: privateHeaders });
});
