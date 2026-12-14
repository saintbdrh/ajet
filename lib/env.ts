import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Server settings, the same on every host.
 *
 * On Cloudflare Workers the values come from Worker vars and secrets; anywhere else
 * (`next start` on a VPS, Docker, `next dev`) they come from environment variables.
 * A Worker value wins when both exist. Blank values count as unset.
 * Public `NEXT_PUBLIC_*` values and DATABASE_URL / S3_* are read from process.env directly,
 * because Next.js and the storage/database clients need them outside a request.
 */
const settingKeys = [
  // Admin sign-in (docs/auth.md)
  "CF_ACCESS_TEAM_DOMAIN",
  "CF_ACCESS_AUD",
  "ADMIN_ALLOWED_EMAILS",
  "ADMIN_ROLE_MAPPINGS",
  // Local development only; ignored in production builds
  "ADMIN_DEV_EMAIL",
  "ADMIN_DEV_ROLE",
  // Client demo on the preview only: open admin with test data, no messages sent (lib/admin.ts)
  "ADMIN_DEMO_MODE",
  // Which request header holds the visitor address (default cf-connecting-ip); see lib/rate-limit.ts
  "CLIENT_IP_HEADER",
  // Public site address, used for links in emails and SEO
  "PUBLIC_SITE_URL",
  // Spam protection and notifications
  "TURNSTILE_SECRET_KEY",
  "TELEGRAM_BOT_TOKEN",
  "TELEGRAM_CHAT_ID",
  "RESEND_API_KEY",
  "QUOTE_FROM_EMAIL",
  "QUOTE_TO_EMAIL",
  // SMS through the operator's dedicated number (lib/notification-channels.ts, docs/notifications.md).
  // SMS_PROVIDER: "mock" keeps messages on the server, "operator" uses the settings below.
  "SMS_PROVIDER",
  "SMS_API_BASE_URL",
  "SMS_API_KEY",
  "SMS_API_USERNAME",
  "SMS_API_PASSWORD",
  "SMS_SENDER",
  // Shared secret for the retry endpoint called by a scheduler (POST /api/notifications/run)
  "NOTIFY_CRON_SECRET",
] as const;

export type SettingKey = (typeof settingKeys)[number];
export type Settings = Partial<Record<SettingKey, string>>;

async function workerBindings(): Promise<Record<string, unknown> | null> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    return env as unknown as Record<string, unknown>;
  } catch {
    // Not running on Workers (VPS, Docker, build): environment variables are the source.
    return null;
  }
}

const clean = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : undefined);

export function getSettingsFromBindings(bindings: object | null): Settings {
  const settings: Settings = {};
  for (const key of settingKeys) {
    const value = clean(bindings ? Reflect.get(bindings, key) : undefined) ?? clean(process.env[key]);
    if (value !== undefined) settings[key] = value;
  }
  return settings;
}

export async function getSettings(): Promise<Settings> {
  return getSettingsFromBindings(await workerBindings());
}
