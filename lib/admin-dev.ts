// Local-development admin sign-in. Pure and dependency-free so tests can prove its limits.
//
// It only ever applies when NODE_ENV is "development" (`next dev`). `next build`, `next start`,
// Docker and Cloudflare Workers all run with NODE_ENV=production, where it is ignored, so a
// stray ADMIN_DEV_EMAIL in a production environment can never open the admin.

export const adminRoles = ["owner", "dispatcher", "content_editor", "hr"] as const;
export type AdminRole = (typeof adminRoles)[number];

export const isAdminRole = (value: unknown): value is AdminRole =>
  typeof value === "string" && (adminRoles as readonly string[]).includes(value);

export type DevAdmin = { email: string; role: AdminRole };

export function devAdmin(
  settings: { ADMIN_DEV_EMAIL?: string; ADMIN_DEV_ROLE?: string },
  nodeEnv: string | undefined,
): DevAdmin | null {
  const email = settings.ADMIN_DEV_EMAIL?.trim().toLowerCase();
  if (!email || nodeEnv !== "development") return null;
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) return null;
  const role = settings.ADMIN_DEV_ROLE?.trim() || "owner";
  return isAdminRole(role) ? { email, role } : null;
}
