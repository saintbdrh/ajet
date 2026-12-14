import { NextResponse } from "next/server";
import { z } from "zod";
import { apiRoute } from "@/lib/api-route";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { getDatabase } from "@/lib/db";

export const runtime = "nodejs";

const headers = { "Cache-Control": "private, no-store" };
const idSchema = z.string().trim().min(5).max(60);
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("note"), id: idSchema, body: z.string().trim().min(1).max(1000) }),
  z.object({ action: z.literal("claim"), id: idSchema }),
  z.object({ action: z.literal("release"), id: idSchema }),
]);

export const GET = apiRoute("admin-quote-notes-read", async (request: Request) => {
  const auth = await requireAdmin(request, ["dispatcher"]);
  if (isAdminResponse(auth)) return auth;

  const id = idSchema.safeParse(new URL(request.url).searchParams.get("id"));
  if (!id.success) {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400, headers });
  }

  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database unavailable." }, { status: 503, headers });

  const quote = await db.prepare("SELECT assigned_to FROM quotes WHERE id = ?")
    .bind(id.data)
    .first<{ assigned_to: string | null }>();
  if (!quote) return NextResponse.json({ ok: false, error: "Request not found." }, { status: 404, headers });

  const notes = await db.prepare(
    "SELECT id, actor, body, created_at FROM quote_internal_notes WHERE quote_id = ? ORDER BY created_at DESC, id DESC LIMIT 100",
  ).bind(id.data).all();

  return NextResponse.json({ ok: true, assignedTo: quote.assigned_to, notes: notes.results }, { headers });
});

export const POST = apiRoute("admin-quote-notes-save", async (request: Request) => {
  const auth = await requireAdmin(request, ["dispatcher"]);
  if (isAdminResponse(auth)) return auth;

  const raw = await request.json().catch(() => null);
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid collaboration action." }, { status: 400, headers });
  }

  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database unavailable." }, { status: 503, headers });

  const action = parsed.data;
  const status = await db.transaction(async (tx) => {
    const quote = await tx.prepare("SELECT assigned_to FROM quotes WHERE id = ? FOR UPDATE")
      .bind(action.id)
      .first<{ assigned_to: string | null }>();
    if (!quote) return 404;
    if (action.action === "claim" && quote.assigned_to && quote.assigned_to !== auth.email) return 409;
    if (action.action === "release" && quote.assigned_to !== auth.email && auth.role !== "owner") return 403;

    if (action.action === "note") {
      await tx.prepare("INSERT INTO quote_internal_notes (quote_id, actor, body) VALUES (?, ?, ?)")
        .bind(action.id, auth.email, action.body)
        .run();
    } else {
      await tx.prepare("UPDATE quotes SET assigned_to = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
        .bind(action.action === "claim" ? auth.email : null, action.id)
        .run();
    }

    await tx.prepare(
      "INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, ?, 'quote', ?, ?)",
    ).bind(
      auth.email,
      `quote_${action.action}`,
      action.id,
      action.action === "note" ? "Internal note added." : action.action,
    ).run();
    return 200;
  });

  if (status !== 200) {
    const error = status === 409
      ? "Already assigned to another dispatcher."
      : status === 404
        ? "Request not found."
        : "Only the assigned dispatcher or owner can release this request.";
    return NextResponse.json({ ok: false, error }, { status, headers });
  }

  return NextResponse.json({ ok: true }, { headers });
});
