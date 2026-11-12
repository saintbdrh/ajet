import { NextResponse } from "next/server";
import { getDatabase } from "@/lib/db";

// Liveness and database check for load balancers, Docker HEALTHCHECK and uptime monitors.
// Reveals no configuration: only whether the app is up and the database answers.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };

export async function GET() {
  let database: "ok" | "unavailable" | "not_configured" = "not_configured";
  try {
    const db = await getDatabase();
    if (db) {
      await db.prepare("SELECT 1").first();
      database = "ok";
    }
  } catch {
    database = "unavailable";
  }
  const ok = database !== "unavailable";
  return NextResponse.json({ ok, database }, { status: ok ? 200 : 503, headers });
}
