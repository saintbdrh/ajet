import { NextResponse } from "next/server";
import { z } from "zod";
import { apiRoute } from "@/lib/api-route";
import { getDatabase } from "@/lib/db";
import { getSettings } from "@/lib/env";
import { notifyStaff } from "@/lib/notifications";
import { clientIp, rateLimited } from "@/lib/rate-limit";
import { readJson, verifyTurnstile } from "@/lib/intake";

// Partner and investor enquiries from the Work With Us section (public). First contact only: the team answers by phone or email.
export const runtime = "nodejs";

const schema = z.object({
  idempotencyKey: z.string().uuid(),
  kind: z.enum(["partner", "investor"]),
  locale: z.enum(["mn", "en"]),
  name: z.string().trim().min(2).max(80),
  organization: z.string().trim().max(160).optional(),
  email: z.string().trim().email().max(120),
  phone: z.string().trim().max(30).regex(/^[0-9+()\-\s]*$/).optional(),
  interest: z.string().trim().max(120).optional(),
  message: z.string().trim().min(5).max(3000),
  consent: z.literal(true),
  token: z.string().max(2048).optional(),
});

const fail = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status });

export const POST = apiRoute("business-inquiry", async (request: Request) => {
  const ip = clientIp(request, await getSettings());
  if (await rateLimited(await getDatabase().catch(() => null), "inquiry", ip, 5, 600)) return fail("rate_limited", 429);
  const body = await readJson(request, 16_384);
  if ("error" in body) return body.error === "too_large" ? fail("request_too_large", 413) : fail("bad_json", 400);
  const raw = body.value;
  // A hidden field only bots fill in: pretend it worked and store nothing.
  if (typeof raw === "object" && raw !== null && "website" in raw && typeof raw.website === "string" && raw.website.length > 0) {
    return NextResponse.json({ ok: true, id: "B-0" });
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) return fail("invalid", 400);
  const d = parsed.data;

  const env = await getSettings();
  const captcha = await verifyTurnstile(d.token, ip, env.TURNSTILE_SECRET_KEY, new URL(request.url).hostname);
  if (captcha === null) {
    console.error("[inquiry] Turnstile is required in production but is not configured.");
    return fail("protection_not_configured", 503);
  }
  if (!captcha) return fail("captcha", 400);

  const db = await getDatabase();
  if (!db) {
    console.error("[inquiry] Database is unavailable; refusing to accept an unpersisted enquiry.");
    return fail("persistence_unavailable", 503);
  }

  const existing = await db.prepare("SELECT id FROM business_inquiries WHERE idempotency_key = ?").bind(d.idempotencyKey).first<{ id: string }>();
  if (existing) return NextResponse.json({ ok: true, id: existing.id });

  const id = `${d.kind === "investor" ? "I" : "P"}-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  try {
    await db.prepare(
      `INSERT INTO business_inquiries (id, idempotency_key, kind, locale, name, organization, email, phone, interest, message, consent)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    ).bind(id, d.idempotencyKey, d.kind, d.locale, d.name, d.organization ?? "", d.email, d.phone ?? "", d.interest ?? "", d.message).run();
  } catch (error) {
    const again = await db.prepare("SELECT id FROM business_inquiries WHERE idempotency_key = ?").bind(d.idempotencyKey).first<{ id: string }>();
    if (again) return NextResponse.json({ ok: true, id: again.id });
    console.error("[inquiry] Could not store the enquiry.", error);
    return fail("persistence_failed", 503);
  }
  // The enquiry is saved. Tell the team (lib/notifications.ts queues and retries); a failure here never loses the enquiry.
  try {
    await notifyStaff(db, env, d.kind === "investor" ? "investor_inquiry_received" : "partner_inquiry_received", {
      quoteId: id, name: d.name, phone: d.phone || undefined, email: d.email, organization: d.organization || undefined,
      notes: [d.interest, d.message].filter(Boolean).join("\n"), requestLocale: d.locale,
    });
  } catch (alertError) {
    console.error(`[inquiry] ${id} is stored, but its team alert could not be queued.`, alertError);
  }
  return NextResponse.json({ ok: true, id });
});
