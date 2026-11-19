import { NextResponse } from "next/server";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { adminRoles } from "@/lib/admin-dev";
import { loadProfiles, profileFields, saveProfileStatement } from "@/lib/admin-profile";
import { apiRoute } from "@/lib/api-route";
import { getDatabase } from "@/lib/db";

// A signed-in admin's own name, phone and language. Everyone can read and change their own; nobody can change someone else's here.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

export const GET = apiRoute("admin-profile", async (request: Request) => {
  const authorization = await requireAdmin(request, [...adminRoles]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  const profile = db ? (await loadProfiles(db)).get(authorization.email) : undefined;
  return NextResponse.json({ ok: true, email: authorization.email, role: authorization.role, name: profile?.name ?? "", phone: profile?.phone ?? "", locale: profile?.locale ?? "mn" }, { headers: privateHeaders });
});

export const PUT = apiRoute("admin-profile-save", async (request: Request) => {
  const authorization = await requireAdmin(request, [...adminRoles]);
  if (isAdminResponse(authorization)) return authorization;
  const parsed = profileFields.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check your details." }, { status: 400, headers: privateHeaders });
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  await saveProfileStatement(db, authorization.email, parsed.data, authorization.email).run();
  return NextResponse.json({ ok: true }, { headers: privateHeaders });
});
