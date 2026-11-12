import { createRemoteJWKSet, errors, jwtVerify } from "jose";
import { devAdmin, isAdminRole, type AdminRole } from "@/lib/admin-dev";
import { getSettings } from "@/lib/env";

export type { AdminRole };

/** `dev` is true only for the local-development sign-in (lib/admin-dev.ts). */
export type AdminAuthorization =
  | { email: string; role: AdminRole; dev?: boolean }
  | { status: 401 | 403 | 503; error: string };

let devNoticeShown = false;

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

  const teamDomain = env.CF_ACCESS_TEAM_DOMAIN?.trim().replace(/^https?:\/\//, "").replace(/\/$/, "");
  const audience = env.CF_ACCESS_AUD?.trim();
  const allowedEmails = (env.ADMIN_ALLOWED_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  const roles = new Map<string, AdminRole>();
  for (const entry of (env.ADMIN_ROLE_MAPPINGS ?? "").split(",")) {
    const [rawEmail, rawRole, ...extra] = entry.split(":");
    const email = rawEmail?.trim().toLowerCase();
    const role = rawRole?.trim();
    if (!email && !role) continue;
    if (!email || extra.length > 0 || !isAdminRole(role)) {
      return { status: 503, error: "Cloudflare Access admin role mappings are invalid." };
    }
    roles.set(email, role);
  }
  if (!teamDomain || !audience || allowedEmails.length === 0 || roles.size === 0) {
    return { status: 503, error: "Cloudflare Access admin settings or role mappings are incomplete." };
  }

  const token = headers.get("cf-access-jwt-assertion");
  if (!token) return { status: 401, error: "Authentication required." };

  const issuer = `https://${teamDomain}`;
  let jwks = jwksByIssuer.get(issuer);
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`));
    jwksByIssuer.set(issuer, jwks);
  }

  try {
    const { payload } = await jwtVerify(token, jwks, { issuer, audience });
    const email = typeof payload.email === "string" ? payload.email.toLowerCase() : "";
    if (!email || !allowedEmails.includes(email)) {
      return { status: 401, error: "This account is not allowed to use the admin." };
    }
    const role = roles.get(email);
    if (!role) return { status: 401, error: "This account has no assigned admin role." };
    return { email, role };
  } catch (error) {
    if (error instanceof errors.JOSEError) {
      return { status: 401, error: "Authentication required." };
    }
    console.error("[admin] Cloudflare Access verification is unavailable.", error);
    return { status: 503, error: "Authentication is temporarily unavailable." };
  }
}
