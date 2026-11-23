import { createRemoteJWKSet, errors, jwtVerify } from "jose";
import { cleanExtraRoles, devAdmin, isAdminRole, type AdminRole } from "@/lib/admin-dev";
import { parseSettingsAccess, settingsRole } from "@/lib/admin-access";
import { getDatabase } from "@/lib/db";
import { getSettings } from "@/lib/env";

export type { AdminRole };

/** `dev` is true only for the local-development sign-in (lib/admin-dev.ts). */
export type AdminAuthorization =
  | { email: string; role: AdminRole; extraRoles?: AdminRole[]; dev?: boolean; demo?: boolean }
  | { status: 401 | 403 | 503; error: string };

let devNoticeShown = false;

/** The client-demo switch (see authorizeAdmin). Off unless the setting is exactly "1". */
export const demoMode = (env: { ADMIN_DEMO_MODE?: string }) => env.ADMIN_DEMO_MODE?.trim() === "1";

const jwksByIssuer = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

export async function authorizeAdmin(headers: Headers): Promise<AdminAuthorization> {
  const env = await getSettings();

  // Local development only: next dev with ADMIN_DEV_EMAIL set. Ignored in every production build.
  const dev = devAdmin(env, process.env.NODE_ENV);
  if (dev) {
    if (!devNoticeShown) {
      devNoticeShown = true;
      console.warn(`[admin] Development sign-in as ${dev.email} (${dev.role}). Cloudflare Access is bypassed in next dev only.`);
    }
    return { ...dev, dev: true };
  }

  // Client demo (ADMIN_DEMO_MODE=1, set only on the preview with test data): visitors without an Access sign-in are let
  // in as owner, and lib/notification-channels.ts sends no email, SMS or Telegram. Never set it on the real site.
  if (demoMode(env) && !headers.get("cf-access-jwt-assertion")) return { email: "demo@preview", role: "owner", demo: true };

  const teamDomain = env.CF_ACCESS_TEAM_DOMAIN?.trim().replace(/^https?:\/\//, "").replace(/\/$/, "");
  const audience = env.CF_ACCESS_AUD?.trim();
  const access = parseSettingsAccess(env.ADMIN_ALLOWED_EMAILS, env.ADMIN_ROLE_MAPPINGS);
  if ("error" in access) return { status: 503, error: access.error };
  if (!teamDomain || !audience) {
    return { status: 503, error: "Cloudflare Access admin settings are incomplete." };
  }

  const token = headers.get("cf-access-jwt-assertion");
  if (!token) return { status: 401, error: "Authentication required." };

  const issuer = `https://${teamDomain}`;
  let jwks = jwksByIssuer.get(issuer);
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`));
    jwksByIssuer.set(issuer, jwks);
  }

  let email: string;
  try {
    const { payload } = await jwtVerify(token, jwks, { issuer, audience });
    email = typeof payload.email === "string" ? payload.email.toLowerCase() : "";
  } catch (error) {
    if (error instanceof errors.JOSEError) {
      return { status: 401, error: "Authentication required." };
    }
    console.error("[admin] Cloudflare Access verification is unavailable.", error);
    return { status: 503, error: "Authentication is temporarily unavailable." };
  }
  if (!email) return { status: 401, error: "This account is not allowed to use the admin." };

  // Settings first (never locked out), then accounts owners manage on the Users screen.
  const fromSettings = settingsRole(access, email);
  if (fromSettings) return { email, role: fromSettings };
  try {
    const db = await getDatabase();
    const row = db ? await db.prepare("SELECT role, extra_roles FROM admin_users WHERE email = ? AND active = 1").bind(email).first<{ role: string; extra_roles: string[] | null }>() : null;
    if (row && isAdminRole(row.role)) {
      // Combined roles: only known extras are taken, never owner (lib/admin-dev.ts).
      const extraRoles = cleanExtraRoles(row.role, row.extra_roles);
      return extraRoles.length ? { email, role: row.role, extraRoles } : { email, role: row.role };
    }
  } catch (error) {
    console.error("[admin] Could not read admin users.", error);
    return { status: 503, error: "Authentication is temporarily unavailable." };
  }
  return { status: 401, error: "This account is not allowed to use the admin." };
}
