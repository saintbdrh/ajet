// Who may use the admin, and with which role. Pure (no I/O) so the rules are unit-tested.
//
// Two sources:
//  1. Settings: ADMIN_ALLOWED_EMAILS + ADMIN_ROLE_MAPPINGS ("email:role,email:role").
//     Always honoured, take precedence, and cannot be changed from the admin, so a
//     deployment can never lock itself out.
//  2. The admin_users table, managed by owners on the admin "Users" screen.
import { isAdminRole, type AdminRole } from "./admin-dev";

export type SettingsAccess = { allowed: Set<string>; roles: Map<string, AdminRole> };

export function parseSettingsAccess(allowedEmails = "", roleMappings = ""): SettingsAccess | { error: string } {
  const allowed = new Set(allowedEmails.split(",").map((email) => email.trim().toLowerCase()).filter(Boolean));
  const roles = new Map<string, AdminRole>();
  for (const entry of roleMappings.split(",")) {
    const [rawEmail, rawRole, ...extra] = entry.split(":");
    const email = rawEmail?.trim().toLowerCase();
    const role = rawRole?.trim();
    if (!email && !role) continue;
    if (!email || extra.length > 0 || !isAdminRole(role)) return { error: "Admin role mappings in the settings are invalid." };
    roles.set(email, role);
  }
  return { allowed, roles };
}

/** Role granted by the settings: the email must be both allowed and mapped. */
export function settingsRole(access: SettingsAccess, email: string): AdminRole | null {
  const key = email.toLowerCase();
  return access.allowed.has(key) ? access.roles.get(key) ?? null : null;
}

export type StoredUser = { email: string; role: AdminRole; active: boolean };
export type UserChange = { email: string; role: AdminRole; active: boolean };
export type ChangeAction = "added" | "role_changed" | "deactivated" | "reactivated";

export const normalizeEmail = (email: string) => email.trim().toLowerCase();
export const isEmail = (email: string) => /^[^\s@]+@[^\s@]+$/.test(email) && email.length <= 254;

/**
 * Checks an owner's change to one account against the guard rails and returns what it does.
 * - Accounts defined in the settings are read-only here.
 * - Nobody changes their own role or access (no accidental self-lockout).
 * - The last active owner (settings and table together) cannot be removed or demoted.
 */
export function planUserChange(
  actor: string,
  change: UserChange,
  stored: StoredUser[],
  access: SettingsAccess,
): { action: ChangeAction | null } | { error: string } {
  const email = normalizeEmail(change.email);
  if (!isEmail(email)) return { error: "Enter a valid email address." };
  if (!isAdminRole(change.role)) return { error: "Choose a valid role." };
  if (settingsRole(access, email)) return { error: "This account is set in the server settings and can only be changed there." };
  if (email === normalizeEmail(actor)) return { error: "You can't change your own access. Ask another owner." };

  const current = stored.find((user) => user.email === email);
  if (!current && !change.active) return { error: "This account does not exist." };
  const action: ChangeAction | null = !current ? "added"
    : current.active && !change.active ? "deactivated"
    : !current.active && change.active ? "reactivated"
    : current.role !== change.role ? "role_changed"
    : null;

  const settingsOwners = [...access.roles].filter(([mapped, role]) => role === "owner" && access.allowed.has(mapped)).length;
  const owners = (users: StoredUser[]) => settingsOwners + users.filter((user) => user.active && user.role === "owner").length;
  const after = stored.filter((user) => user.email !== email).concat({ email, role: change.role, active: change.active });
  // Only a change that removes the last owner is refused; a new setup with no owner yet can still add people.
  if (owners(stored) > 0 && owners(after) === 0) return { error: "At least one active owner must remain." };
  return { action };
}
