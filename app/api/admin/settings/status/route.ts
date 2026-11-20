import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { getDatabase } from "@/lib/db";
import { getSettings } from "@/lib/env";
import { channelAdapters, smsTransportFor } from "@/lib/notification-channels";
import { getStorage } from "@/lib/storage";

// Which outside services the site is connected to (owners only). It says whether each one is set up, never what a key is,
// and a POST sends one test message so an owner can see it really arrives.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

export const GET = apiRoute("admin-settings-status", async (request: Request) => {
  const authorization = await requireAdmin(request, ["owner"]);
  if (isAdminResponse(authorization)) return authorization;
  const env = await getSettings();
  const db = await getDatabase();
  const migrations = db ? await db.prepare("SELECT count(*)::int AS n, max(name) AS latest FROM schema_migrations").first<{ n: number; latest: string | null }>().catch(() => null) : null;
  const recipients = db ? await db.prepare("SELECT count(*)::int AS n FROM notification_recipients WHERE active = 1").first<{ n: number }>().catch(() => null) : null;
  const sms = smsTransportFor(env);
  return NextResponse.json({
    ok: true,
    services: {
      database: { ready: Boolean(db), detail: migrations ? `${migrations.n} · ${migrations.latest ?? ""}` : "" },
      email: { ready: Boolean(env.RESEND_API_KEY && env.QUOTE_FROM_EMAIL), detail: env.QUOTE_FROM_EMAIL ?? "" },
      sms: { ready: Boolean(sms), detail: env.SMS_PROVIDER ?? "" },
      telegram: { ready: Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID), detail: "" },
      spam: { ready: Boolean(env.TURNSTILE_SECRET_KEY && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY), detail: "" },
      storage: { ready: Boolean(getStorage()), detail: "" },
      site: { ready: Boolean(env.PUBLIC_SITE_URL), detail: env.PUBLIC_SITE_URL ?? "" },
      retries: { ready: Boolean(env.NOTIFY_CRON_SECRET), detail: "" },
    },
    alertRecipients: recipients?.n ?? 0,
  }, { headers: privateHeaders });
});

const testSchema = z.object({ channel: z.enum(["email", "sms", "telegram"]) });

export const POST = apiRoute("admin-settings-test", async (request: Request) => {
  const authorization = await requireAdmin(request, ["owner"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = testSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Choose what to test." }, { status: 400, headers: privateHeaders });
  const env = await getSettings();
  const adapter = channelAdapters()[parsed.data.channel];
  if (!adapter.configured(env)) return NextResponse.json({ ok: false, error: "This service is not set up on the server yet." }, { status: 422, headers: privateHeaders });

  let to = authorization.email;
  if (parsed.data.channel === "sms") {
    const db = await getDatabase();
    const profile = db ? await db.prepare("SELECT phone FROM admin_profiles WHERE email = ?").bind(authorization.email).first<{ phone: string }>() : null;
    if (!profile?.phone) return NextResponse.json({ ok: false, error: "Add your phone number under My profile first." }, { status: 422, headers: privateHeaders });
    to = profile.phone;
  }
  if (parsed.data.channel === "telegram") to = env.TELEGRAM_CHAT_ID ?? "";
  const result = await adapter.send({ to, subject: "AJet test message", body: "AJet: this is a test message from the admin. / Админаас илгээсэн туршилтын мессеж." }, env)
    .catch((error) => ({ ok: false as const, error: String(error), retryable: false }));
  if (!result.ok) return NextResponse.json({ ok: false, error: `The test did not go through: ${result.error.slice(0, 160)}` }, { status: 502, headers: privateHeaders });
  return NextResponse.json({ ok: true, to: parsed.data.channel === "telegram" ? "Telegram" : to }, { headers: privateHeaders });
});
