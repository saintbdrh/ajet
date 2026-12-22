import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { revalidatePublicContent } from "@/lib/content-cache";
import { getDatabase } from "@/lib/db";
import { isHomeCardId, type HomeCardList } from "@/lib/home-cards";
import { checkCardContent, listHomeCards, writeHomeCard } from "@/lib/home-cards-store";

// One card staff added to the home page: PUT saves its content, DELETE removes it (the change history keeps it, so it can be restored).
// Built-in cards are not here: they are hidden from the website editor's Sections panel instead.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };
type Context = { params: Promise<{ id: string }> };
const notFound = () => NextResponse.json({ ok: false, error: "Card not found." }, { status: 404, headers: privateHeaders });

export const PUT = apiRoute("admin-home-card-save", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const { id } = await params;
  if (!isHomeCardId(id)) return notFound();
  const body = z.object({ content: z.unknown() }).safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ ok: false, error: "Send the card's content." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const current = await db.prepare("SELECT list FROM home_cards WHERE id = ?").bind(id).first<{ list: HomeCardList }>();
  if (!current) return notFound();
  const checked = await checkCardContent(current.list, body.data.content);
  if ("error" in checked) return NextResponse.json({ ok: false, error: checked.error }, { status: 400, headers: privateHeaders });
  await db.transaction((tx) => writeHomeCard(tx, id, { list: current.list, content: checked.content }, authorization.email, "home_card_saved"));
  revalidatePublicContent();
  revalidatePath("/[locale]", "page");
  return NextResponse.json({ ok: true, cards: await listHomeCards(db) }, { headers: privateHeaders });
});

export const DELETE = apiRoute("admin-home-card-delete", async (request: Request, { params }: Context) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const { id } = await params;
  if (!isHomeCardId(id)) return notFound();
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  if (!await db.prepare("SELECT 1 FROM home_cards WHERE id = ?").bind(id).first()) return notFound();
  await db.transaction((tx) => writeHomeCard(tx, id, null, authorization.email, "home_card_deleted"));
  revalidatePublicContent();
  revalidatePath("/[locale]", "page");
  return NextResponse.json({ ok: true, cards: await listHomeCards(db) }, { headers: privateHeaders });
});
