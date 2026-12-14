// Local-development admin sign-in. Pure and dependency-free so tests can prove its limits.
//
// It only ever applies when NODE_ENV is "development" (`next dev`). `next build`, `next start`,
// Docker and Cloudflare Workers all run with NODE_ENV=production, where it is ignored, so a
// stray ADMIN_DEV_EMAIL in a production environment can never open the admin.

export const adminRoles = ["owner", "dispatcher", "content_editor", "hr"] as const;
export type AdminRole = (typeof adminRoles)[number];

export const isAdminRole = (value: unknown): value is AdminRole =>
  typeof value === "string" && (adminRoles as readonly string[]).includes(value);

/**
 * Roles a person can hold on top of their main role (combined roles, set on the admin Users screen). Owner is never an
 * extra: an owner already passes every check. Migration 0019 allows exactly these in admin_users.extra_roles.
 */
export const extraRoleChoices = ["dispatcher", "content_editor", "hr"] as const;
export type ExtraRole = (typeof extraRoleChoices)[number];
export const isExtraRole = (value: unknown): value is ExtraRole =>
  typeof value === "string" && (extraRoleChoices as readonly string[]).includes(value);

/** The extras that add something: known, not the main role, no repeats, none at all for an owner. */
export function cleanExtraRoles(role: AdminRole, extras: readonly unknown[] | null | undefined): ExtraRole[] {
  if (role === "owner" || !extras) return [];
  return [...new Set(extras.filter(isExtraRole))].filter((extra) => extra !== role);
}

/** Whether a signed-in person may act as `wanted`: owners always, otherwise by their main role or one of their extras. */
export function hasRole(who: { role: AdminRole; extraRoles?: readonly AdminRole[] }, wanted: AdminRole): boolean {
  return who.role === "owner" || who.role === wanted || (who.extraRoles?.includes(wanted) ?? false);
}

/** Hosts where the client-demo switch may work: the Workers preview and local machines, never a real domain. */
const isPreviewHost = (host: string) => host === "localhost" || host === "127.0.0.1" || host.endsWith(".workers.dev");
let demoRefusalLogged = false;

/**
 * The client-demo switch (lib/admin.ts lets every visitor in as owner; lib/notification-channels.ts sends nothing).
 * On only when ADMIN_DEMO_MODE is exactly "1" AND PUBLIC_SITE_URL is a preview host, so the same setting copied to the
 * real site (custom domain, VPS) is ignored and the normal Access sign-in applies.
 */
export function demoMode(settings: { ADMIN_DEMO_MODE?: string; PUBLIC_SITE_URL?: string }): boolean {
  if (settings.ADMIN_DEMO_MODE?.trim() !== "1") return false;
  let host = "";
  try { host = new URL(settings.PUBLIC_SITE_URL ?? "").hostname.toLowerCase(); } catch { /* missing or invalid: not a preview */ }
  if (isPreviewHost(host)) return true;
  if (!demoRefusalLogged) {
    demoRefusalLogged = true;
    console.error("[admin] ADMIN_DEMO_MODE=1 is ignored: PUBLIC_SITE_URL is not a preview host (*.workers.dev or localhost).");
  }
  return false;
}

export type DevAdmin = { email: string; role: AdminRole; extraRoles?: ExtraRole[] };

/** ADMIN_DEV_ROLE may list extras after the main role ("dispatcher,content_editor") to try combined roles locally. */
export function devAdmin(
  settings: { ADMIN_DEV_EMAIL?: string; ADMIN_DEV_ROLE?: string },
  nodeEnv: string | undefined,
): DevAdmin | null {
  const email = settings.ADMIN_DEV_EMAIL?.trim().toLowerCase();
  if (!email || nodeEnv !== "development") return null;
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) return null;
  const [role, ...rest] = (settings.ADMIN_DEV_ROLE?.trim() || "owner").split(",").map((value) => value.trim());
  if (!isAdminRole(role) || !rest.every(isExtraRole)) return null;
  const extraRoles = cleanExtraRoles(role, rest);
  return extraRoles.length ? { email, role, extraRoles } : { email, role };
}
