import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { normalizeEmail, parseSettingsAccess, planUserChange, settingsRole, type StoredUser } from "@/lib/admin-access";
import { adminRoles, cleanExtraRoles, extraRoleChoices, isAdminRole } from "@/lib/admin-dev";
import { loadProfiles, profileFields, saveProfileStatement } from "@/lib/admin-profile";
import { getDatabase } from "@/lib/db";
import { getSettings } from "@/lib/env";
import { sendStaffMail, welcomeEmail } from "@/lib/staff-mail";

// Staff accounts (owners only). Accounts from the server settings are listed read-only.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

const changeSchema = z.object({
  email: z.string().trim().min(3).max(254),
  role: z.enum(adminRoles),
  active: z.boolean(),
  /** Combined roles on top of the main one. Left out (the table's role and active toggles), the current extras are kept. */
  extraRoles: z.array(z.enum(extraRoleChoices)).max(extraRoleChoices.length).optional(),
  /** Present when the person is added or edited as a whole; role and active toggles in the table leave them out. */
  profile: profileFields.optional(),
  /** Send the welcome email to a newly added person. */
  welcome: z.boolean().optional(),
});

type Row = { email: string; role: string; active: number; extra_roles: string[] | null; updated_by: string; updated_at: string };

async function settingsAccess() {
  const settings = await getSettings();
  return parseSettingsAccess(settings.ADMIN_ALLOWED_EMAILS, settings.ADMIN_ROLE_MAPPINGS);
}

export async function GET(request: Request) {
  const authorization = await requireAdmin(request, ["owner"]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const access = await settingsAccess();
  if ("error" in access) return NextResponse.json({ ok: false, error: access.error }, { status: 503, headers: privateHeaders });

  try {
    const rows = await db.prepare("SELECT email, role, active, extra_roles, updated_by, updated_at FROM admin_users ORDER BY active DESC, email").all<Row>();
    const events = await db.prepare(
      "SELECT email, action, role, extra_roles, actor, created_at FROM admin_user_events ORDER BY created_at DESC, id DESC LIMIT 30",
    ).all<{ email: string; action: string; role: string; extra_roles: string[]; actor: string; created_at: string }>();
    const profiles = await loadProfiles(db);
    const withProfile = <T extends { email: string }>(user: T) => ({ ...user, name: profiles.get(user.email)?.name ?? "", phone: profiles.get(user.email)?.phone ?? "", locale: profiles.get(user.email)?.locale ?? "mn" });
    const fromSettings = [...access.allowed]
      .map((email) => ({ email, role: settingsRole(access, email) }))
      .filter((user) => user.role)
      .map((user) => withProfile({ ...user, extraRoles: [] as string[], active: true, source: "settings" as const, updatedBy: null, updatedAt: null }));
    const stored = rows.results
      .filter((row) => !settingsRole(access, row.email))
      .map((row) => withProfile({ email: row.email, role: row.role, extraRoles: isAdminRole(row.role) ? cleanExtraRoles(row.role, row.extra_roles) : [], active: row.active === 1, source: "admin" as const, updatedBy: row.updated_by, updatedAt: row.updated_at }));
    return NextResponse.json({ ok: true, me: authorization.email, items: [...fromSettings, ...stored], events: events.results }, { headers: privateHeaders });
  } catch (error) {
    console.error("[admin] Could not load admin users.", error);
    return NextResponse.json({ ok: false, error: "Could not load staff accounts. Has `npm run db:migrate` been run?" }, { status: 500, headers: privateHeaders });
  }
}

export async function PUT(request: Request) {
  const authorization = await requireAdmin(request, ["owner"]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = changeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: parsed.error.issues.find((issue) => issue.path[0] === "profile")?.message ?? "Enter an email, a role and whether the account is active." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const access = await settingsAccess();
  if ("error" in access) return NextResponse.json({ ok: false, error: access.error }, { status: 503, headers: privateHeaders });

  const change = { ...parsed.data, email: normalizeEmail(parsed.data.email) };
  // An account set in the server settings, or the owner's own account, keeps its role; but its name, phone and language can be edited.
  if (change.profile && (settingsRole(access, change.email) || change.email === normalizeEmail(authorization.email))) {
    await saveProfileStatement(db, change.email, change.profile, authorization.email).run();
    return NextResponse.json({ ok: true, action: null, welcome: "skipped" }, { headers: privateHeaders });
  }
  try {
    const outcome = await db.transaction(async (tx) => {
      // Lock the table so two owners can't remove the last owner at the same time.
      await tx.prepare("LOCK TABLE admin_users IN SHARE ROW EXCLUSIVE MODE").run();
      const rows = await tx.prepare("SELECT email, role, active, extra_roles FROM admin_users").all<{ email: string; role: string; active: number; extra_roles: string[] | null }>();
      const stored: StoredUser[] = rows.results.filter((row) => isAdminRole(row.role))
        .map((row) => ({ email: row.email, role: row.role as StoredUser["role"], active: row.active === 1 }));
      const checked = planUserChange(authorization.email, change, stored, access);
      if ("error" in checked) return checked;
      // Combined roles: kept as they are unless sent; an owner has none. Changing only them counts as a role change.
      const currentRow = rows.results.find((row) => row.email === change.email);
      const currentExtras = currentRow && isAdminRole(currentRow.role) ? cleanExtraRoles(currentRow.role, currentRow.extra_roles) : [];
      const extras = cleanExtraRoles(change.role, change.extraRoles ?? currentExtras);
      const extrasChanged = extras.length !== currentExtras.length || extras.some((extra) => !currentExtras.includes(extra));
      const plan = checked.action === null && currentRow && extrasChanged ? { action: "role_changed" as const } : checked;
      if (plan.action === null) {
        // Nothing about access changed; the details (name, phone, language) may still have.
        if (change.profile) await saveProfileStatement(tx, change.email, change.profile, authorization.email).run();
        return plan;
      }
      await tx.prepare(
        `INSERT INTO admin_users (email, role, active, extra_roles, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT (email) DO UPDATE SET role = EXCLUDED.role, active = EXCLUDED.active, extra_roles = EXCLUDED.extra_roles,
           updated_by = EXCLUDED.updated_by, updated_at = CURRENT_TIMESTAMP`,
      ).bind(change.email, change.role, change.active ? 1 : 0, extras, authorization.email, authorization.email).run();
      await tx.prepare("INSERT INTO admin_user_events (email, action, role, extra_roles, actor) VALUES (?, ?, ?, ?, ?)")
        .bind(change.email, plan.action, change.role, extras, authorization.email).run();
      if (change.profile) await saveProfileStatement(tx, change.email, change.profile, authorization.email).run();
      return plan;
    });
    if ("error" in outcome) return NextResponse.json({ ok: false, error: outcome.error }, { status: 409, headers: privateHeaders });
    // The welcome email goes out after the account is saved; if it cannot be sent the account still exists and the owner is told.
    let welcome: "sent" | "failed" | "skipped" = "skipped";
    if (change.welcome && change.profile && outcome.action === "added") {
      const owner = await db.prepare("SELECT full_name FROM admin_profiles WHERE email = ?").bind(authorization.email).first<{ full_name: string }>();
      const text = welcomeEmail(change.profile.locale, { name: change.profile.name, role: change.role, staff: owner?.full_name.trim() || authorization.email, siteUrl: (await getSettings()).PUBLIC_SITE_URL });
      const sent = await sendStaffMail(db, await getSettings(), {
        target: { kind: "customer", refId: change.email, email: change.email, name: change.profile.name, locale: change.profile.locale, vars: {} },
        locale: change.profile.locale, subject: text.subject, body: text.body, sentBy: authorization.email, replyTo: authorization.email, log: false,
      });
      welcome = sent.ok ? "sent" : "failed";
    }
    return NextResponse.json({ ok: true, action: outcome.action, welcome }, { headers: privateHeaders });
  } catch (error) {
    console.error("[admin] Could not save admin user.", error);
    return NextResponse.json({ ok: false, error: "Could not save the account." }, { status: 500, headers: privateHeaders });
  }
}
