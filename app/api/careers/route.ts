import { NextResponse } from "next/server";
import { z } from "zod";
import { getDatabase } from "@/lib/db";
import { getSettings } from "@/lib/env";
import { clientIp, rateLimited } from "@/lib/rate-limit";
import { MAX_CV_BYTES, looksLikePdf, safeFilename } from "@/lib/hr-shared";
import { ulaanbaatarToday } from "@/lib/hr";

export const runtime = "nodejs";
const schema = z.object({
  id: z.string().uuid(), locale: z.enum(["mn", "en"]),
  name: z.string().trim().min(2).max(100), email: z.string().trim().email().max(160).transform((s) => s.toLowerCase()),
  phone: z.string().trim().max(30).regex(/^[\d+()\-\s]*$/), area: z.enum(["0", "1", "2", "3", "4"]),
  experience: z.string().trim().max(2000), consent: z.literal(true), website: z.literal(""), token: z.string().max(2048),
  // The posting being applied for (optional: leaving it out is general interest).
  job: z.union([z.literal(""), z.string().uuid()]).optional(),
});
// Throttled per visitor across all app instances; Turnstile is required in production. Email cooldown is persisted below.
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return NextResponse.json({ error: "origin" }, { status: 403 });
  const ip = clientIp(request, await getSettings());
  if (await rateLimited(await getDatabase().catch(() => null), "careers", ip, 5, 600)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  // The form sends multipart (so a CV can be attached); plain JSON without a file is still accepted.
  let data: unknown;
  let cv: File | null = null;
  const multipart = (request.headers.get("content-type") ?? "").startsWith("multipart/form-data");
  if (Number(request.headers.get("content-length") ?? 0) > (multipart ? MAX_CV_BYTES + 100_000 : 12_000)) return NextResponse.json({ error: "size" }, { status: 413 });
  try {
    if (multipart) {
      const form = await request.formData();
      const fields = Object.fromEntries([...form.entries()].filter((entry): entry is [string, string] => typeof entry[1] === "string"));
      data = { ...fields, consent: fields.consent === "true" || fields.consent === "on" };
      const file = form.get("cv");
      if (file instanceof File && file.size > 0) cv = file;
    } else {
      const text = await request.text();
      if (text.length > 12_000) return NextResponse.json({ error: "size" }, { status: 413 });
      data = JSON.parse(text);
    }
  } catch { return NextResponse.json({ error: "invalid" }, { status: 400 }); }
  const parsed = schema.safeParse(data);
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  let cvBytes: Uint8Array | null = null;
  if (cv) {
    if (cv.size > MAX_CV_BYTES) return NextResponse.json({ error: "cv_too_large" }, { status: 413 });
    cvBytes = new Uint8Array(await cv.arrayBuffer());
    if (!looksLikePdf(cvBytes)) return NextResponse.json({ error: "cv_invalid" }, { status: 400 });
  }
  try {
    const env = await getSettings();
    const secret = env.TURNSTILE_SECRET_KEY;
    if (process.env.NODE_ENV === "production" && !secret) return NextResponse.json({ error: "unavailable" }, { status: 503 });
    if (secret) {
      if (!parsed.data.token) return NextResponse.json({ error: "verification" }, { status: 400 });
      const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: new URLSearchParams({ secret, response: parsed.data.token }), signal: AbortSignal.timeout(5000) });
      const result = await response.json() as { success?: boolean; hostname?: string };
      if (!result.success || result.hostname !== new URL(request.url).hostname) return NextResponse.json({ error: "verification" }, { status: 400 });
    }
    const db = await getDatabase();
    if (!db) return NextResponse.json({ error: "unavailable" }, { status: 503 });
    const d = parsed.data;
    const status = await db.transaction(async (tx) => {
      // Serialize submissions from the same address across app instances.
      await tx.prepare("SELECT pg_advisory_xact_lock(hashtext(?))").bind(d.email).all();
      const existing = await tx.prepare("SELECT id FROM career_interests WHERE id = ?").bind(d.id).first();
      if (existing) return "saved";
      const recent = await tx.prepare("SELECT id FROM career_interests WHERE email = ? AND created_at > CURRENT_TIMESTAMP - INTERVAL '10 minutes' LIMIT 1").bind(d.email).first();
      if (recent) return "limited";
      let jobId: string | null = null;
      if (d.job) {
        // Only an open posting can be applied to.
        const job = await tx.prepare("SELECT id FROM job_postings WHERE id = ? AND status = 'open' AND (closes_on IS NULL OR closes_on >= ?::date)").bind(d.job, ulaanbaatarToday()).first<{ id: string }>();
        if (!job) return "job_closed";
        jobId = job.id;
      }
      await tx.prepare("INSERT INTO career_interests (id, locale, full_name, email, phone, area, experience, job_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(d.id, d.locale, d.name, d.email, d.phone, Number(d.area), d.experience, jobId).run();
      if (cv && cvBytes) await tx.prepare("INSERT INTO career_files (interest_id, filename, content_type, size_bytes, data) VALUES (?, ?, 'application/pdf', ?, ?)").bind(d.id, safeFilename(cv.name), cvBytes.byteLength, Buffer.from(cvBytes)).run();
      return "saved";
    });
    if (status === "job_closed") return NextResponse.json({ error: "job_closed" }, { status: 400 });
    return status === "limited" ? NextResponse.json({ error: "rate_limited" }, { status: 429 }) : NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) { console.error("[careers] Registration unavailable.", error); return NextResponse.json({ error: "unavailable" }, { status: 503 }); }
}
