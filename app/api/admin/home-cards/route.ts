import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { revalidatePublicContent } from "@/lib/content-cache";
import { getDatabase } from "@/lib/db";
import { homeCardLists, newHomeCardId } from "@/lib/home-cards";
import { checkCardContent, listHomeCards, writeHomeCard } from "@/lib/home-cards-store";

// Cards staff add to the home page (owners and content editors, from the website editor): GET lists them, POST adds one to a list. A new
// card comes last in its list until an editor moves it (layout_orders). Each change is a content revision and an audit line.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };
const createSchema = z.object({ list: z.enum(homeCardLists), content: z.unknown() });

export const GET = apiRoute("admin-home-cards-read", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  return NextResponse.json({ ok: true, cards: await listHomeCards(db) }, { headers: privateHeaders });
});

export const POST = apiRoute("admin-home-cards-create", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Choose the list for the new card." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const checked = await checkCardContent(parsed.data.list, parsed.data.content);
  if ("error" in checked) return NextResponse.json({ ok: false, error: checked.error }, { status: 400, headers: privateHeaders });
  const id = newHomeCardId();
  await db.transaction((tx) => writeHomeCard(tx, id, { list: parsed.data.list, content: checked.content }, authorization.email, "home_card_created"));
  revalidatePublicContent();
  revalidatePath("/[locale]", "page");
  return NextResponse.json({ ok: true, id, cards: await listHomeCards(db) }, { headers: privateHeaders });
});
