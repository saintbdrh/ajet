import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { apiRoute } from "@/lib/api-route";
import { getDatabase } from "@/lib/db";
import { getSettings } from "@/lib/env";
import { processOutbox } from "@/lib/notifications";

// Retries queued messages that could not be delivered the first time.
// Call it every minute or two from a scheduler (a Cloudflare Cron Trigger, or cron on a VPS):
//   curl -X POST -H "Authorization: Bearer $NOTIFY_CRON_SECRET" https://your-site/api/notifications/run
// The site also retries when staff open the admin and after each new request, so this is the safety net
// for quiet periods. Without NOTIFY_CRON_SECRET the endpoint does not exist.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

function sameSecret(given: string, expected: string): boolean {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const POST = apiRoute("notifications-run", async (request: Request) => {
  const env = await getSettings();
  const secret = env.NOTIFY_CRON_SECRET;
  if (!secret) return new NextResponse(null, { status: 404 });
  const header = request.headers.get("authorization") ?? "";
  if (!header.startsWith("Bearer ") || !sameSecret(header.slice(7), secret)) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401, headers: privateHeaders });
  }
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const summary = await processOutbox(db, env, { limit: 50 });
  return NextResponse.json({ ok: true, ...summary }, { headers: privateHeaders });
});
