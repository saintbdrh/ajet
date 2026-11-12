import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { normalizeEmail, parseSettingsAccess, planUserChange, settingsRole, type StoredUser } from "@/lib/admin-access";
import { adminRoles, isAdminRole } from "@/lib/admin-dev";
import { getDatabase } from "@/lib/db";
import { getSettings } from "@/lib/env";

// Staff accounts (owners only). Accounts from the server settings are listed read-only.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

const changeSchema = z.object({
  email: z.string().trim().min(3).max(254),
  role: z.enum(adminRoles),
  active: z.boolean(),
});

type Row = { email: string; role: string; active: number; updated_by: string; updated_at: string };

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
    const rows = await db.prepare("SELECT email, role, active, updated_by, updated_at FROM admin_users ORDER BY active DESC, email").all<Row>();
    const events = await db.prepare(
      "SELECT email, action, role, actor, created_at FROM admin_user_events ORDER BY created_at DESC, id DESC LIMIT 30",
    ).all<{ email: string; action: string; role: string; actor: string; created_at: string }>();
    const fromSettings = [...access.allowed]
      .map((email) => ({ email, role: settingsRole(access, email) }))
      .filter((user) => user.role)
      .map((user) => ({ ...user, active: true, source: "settings" as const, updatedBy: null, updatedAt: null }));
    const stored = rows.results
      .filter((row) => !settingsRole(access, row.email))
      .map((row) => ({ email: row.email, role: row.role, active: row.active === 1, source: "admin" as const, updatedBy: row.updated_by, updatedAt: row.updated_at }));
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
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Enter an email, a role and whether the account is active." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const access = await settingsAccess();
  if ("error" in access) return NextResponse.json({ ok: false, error: access.error }, { status: 503, headers: privateHeaders });

  const change = { ...parsed.data, email: normalizeEmail(parsed.data.email) };
  try {
    const outcome = await db.transaction(async (tx) => {
      // Lock the table so two owners can't remove the last owner at the same time.
      await tx.prepare("LOCK TABLE admin_users IN SHARE ROW EXCLUSIVE MODE").run();
      const rows = await tx.prepare("SELECT email, role, active FROM admin_users").all<{ email: string; role: string; active: number }>();
      const stored: StoredUser[] = rows.results.filter((row) => isAdminRole(row.role))
        .map((row) => ({ email: row.email, role: row.role as StoredUser["role"], active: row.active === 1 }));
      const plan = planUserChange(authorization.email, change, stored, access);
      if ("error" in plan || plan.action === null) return plan;
      await tx.prepare(
        `INSERT INTO admin_users (email, role, active, created_by, updated_by) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (email) DO UPDATE SET role = EXCLUDED.role, active = EXCLUDED.active,
           updated_by = EXCLUDED.updated_by, updated_at = CURRENT_TIMESTAMP`,
      ).bind(change.email, change.role, change.active ? 1 : 0, authorization.email, authorization.email).run();
      await tx.prepare("INSERT INTO admin_user_events (email, action, role, actor) VALUES (?, ?, ?, ?)")
        .bind(change.email, plan.action, change.role, authorization.email).run();
      return plan;
    });
    if ("error" in outcome) return NextResponse.json({ ok: false, error: outcome.error }, { status: 409, headers: privateHeaders });
    return NextResponse.json({ ok: true, action: outcome.action }, { headers: privateHeaders });
  } catch (error) {
    console.error("[admin] Could not save admin user.", error);
    return NextResponse.json({ ok: false, error: "Could not save the account." }, { status: 500, headers: privateHeaders });
  }
}
