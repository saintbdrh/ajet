import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { revalidatePublicContent } from "@/lib/content-cache";
import { getDatabase } from "@/lib/db";
import { majorToMinor } from "@/lib/money";
import { freeId, listPlaces, listRoutes, routeFields, slugify } from "@/lib/routes";

// Routes and tours (content editors and owners): the list with the places and internal prices to choose from, and adding one.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

export const GET = apiRoute("admin-routes-list", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const [routes, places, prices] = await Promise.all([
    listRoutes(db), listPlaces(db),
    db.prepare("SELECT id, label_mn, label_en, amount_minor, currency FROM pricing_items WHERE kind = 'route' ORDER BY order_index, id")
      .all<{ id: string; label_mn: string; label_en: string; amount_minor: number; currency: string }>(),
  ]);
  return NextResponse.json({ ok: true, routes, places, prices: prices.results.map((row) => ({ id: row.id, labelMn: row.label_mn, labelEn: row.label_en, amountMinor: row.amount_minor, currency: row.currency })) }, { headers: privateHeaders });
});

export const POST = apiRoute("admin-routes-create", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = routeFields.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check the route." }, { status: 400, headers: privateHeaders });
  const r = parsed.data;
  if (r.kind === "tour" && r.stops.length < 2) return NextResponse.json({ ok: false, error: "A tour needs at least two stops." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  if (r.kind === "standard") {
    const places = await db.prepare("SELECT count(*)::int AS n FROM route_places WHERE kind = 'planner' AND id IN (?, ?)").bind(r.fromPlace, r.toPlace).first<{ n: number }>();
    if ((places?.n ?? 0) !== 2) return NextResponse.json({ ok: false, error: "Both ends must be planner places." }, { status: 400, headers: privateHeaders });
  }
  const id = await freeId(db, "routes", slugify(r.nameEn, "route"));
  const priceMinor = r.packagePrice !== null && r.packageCurrency ? majorToMinor(String(r.packagePrice), r.packageCurrency) : null;
  await db.transaction(async (tx) => {
    await tx.prepare(
      `INSERT INTO routes (id, kind, name_mn, name_en, from_place, to_place, flight_minutes, note_mn, note_en, pricing_item_id, show_price,
         package_price_minor, package_currency, package_party, notice_mn, notice_en, is_published, order_index, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(id, r.kind, r.nameMn, r.nameEn, r.kind === "standard" ? r.fromPlace : null, r.kind === "standard" ? r.toPlace : null, r.flightMinutes, r.noteMn, r.noteEn,
      r.kind === "standard" ? r.pricingItemId : null, r.showPrice && r.kind === "standard" ? 1 : 0, priceMinor, r.packageCurrency, r.packageParty, r.noticeMn, r.noticeEn,
      r.isPublished ? 1 : 0, r.orderIndex, authorization.email).run();
    if (r.kind === "tour") for (const stop of r.stops) await tx.prepare("INSERT INTO route_stops (route_id, position, variant, name_mn, name_en) VALUES (?, ?, ?, ?, ?)").bind(id, stop.position, stop.variant, stop.mn, stop.en).run();
    await tx.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, 'route_created', 'route', ?, ?)").bind(authorization.email, id, `${r.nameEn} (${r.kind})`).run();
  });
  revalidatePublicContent();
  revalidatePath("/[locale]", "layout");
  return NextResponse.json({ ok: true, id }, { headers: privateHeaders });
});
