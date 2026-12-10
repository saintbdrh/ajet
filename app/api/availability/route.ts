import { NextResponse } from "next/server";
import { apiRoute } from "@/lib/api-route";
import { isDayString, unavailableDays } from "@/lib/availability";
import { getDatabase } from "@/lib/db";
import { helicoptersNeeded, MAX_PASSENGERS } from "@/lib/flight-locations";

// Public: the days in a range that cannot be requested because too few helicopters are free (lib/availability.ts). `pax` (optional,
// default 1) is the group size: up to 8 people need one helicopter, 9 to 16 need both.
// Only dates go out, never who booked or why. The booking calendars grey these days out; the quote API refuses them as well.
export const runtime = "nodejs";

export const GET = apiRoute("availability", async (request: Request) => {
  const url = new URL(request.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  if (!isDayString(from) || !isDayString(to) || to < from || Date.parse(to) - Date.parse(from) > 100 * 86_400_000) {
    return NextResponse.json({ ok: false, error: "Choose a range of at most 100 days." }, { status: 400 });
  }
  const db = await getDatabase().catch(() => null);
  const pax = Math.min(Math.max(Number(url.searchParams.get("pax")) || 1, 1), MAX_PASSENGERS);
  const unavailable = await unavailableDays(db, from, to, helicoptersNeeded(pax));
  return NextResponse.json({ ok: true, unavailable }, { headers: { "Cache-Control": "public, max-age=60, s-maxage=60" } });
});
