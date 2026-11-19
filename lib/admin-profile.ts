// Name, phone and language of the people who use the admin (table `admin_profiles`), kept apart from the access list
// (`admin_users` and the server settings) so it works the same for accounts that come from either.
import { z } from "zod";
import type { Database } from "@/lib/db";
import { normalizeMnPhone } from "@/lib/phone";

export const profileFields = z.object({
  name: z.string().trim().min(1, "Enter the person's name.").max(120),
  /** Empty, or a Mongolian number (8 digits, with or without +976). */
  phone: z.string().trim().max(40).refine((value) => value === "" || normalizeMnPhone(value) !== null, "Enter an 8-digit Mongolian phone number."),
  locale: z.enum(["mn", "en"]),
});
export type ProfileFields = z.infer<typeof profileFields>;
export type Profile = { email: string; name: string; phone: string; locale: "mn" | "en" };

export function saveProfileStatement(db: Database, email: string, fields: ProfileFields, actor: string) {
  const phone = fields.phone === "" ? "" : normalizeMnPhone(fields.phone) ?? "";
  return db.prepare(
    `INSERT INTO admin_profiles (email, full_name, phone, locale, updated_by) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name, phone = EXCLUDED.phone, locale = EXCLUDED.locale,
       updated_by = EXCLUDED.updated_by, updated_at = CURRENT_TIMESTAMP`,
  ).bind(email, fields.name, phone, fields.locale, actor);
}

export async function loadProfiles(db: Database): Promise<Map<string, Profile>> {
  const rows = await db.prepare("SELECT email, full_name, phone, locale FROM admin_profiles").all<{ email: string; full_name: string; phone: string; locale: string }>();
  return new Map(rows.results.map((row) => [row.email, { email: row.email, name: row.full_name, phone: row.phone, locale: row.locale === "en" ? "en" : "mn" }]));
}
