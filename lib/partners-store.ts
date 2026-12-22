import { unstable_cache } from "next/cache";
import { CONTENT_CACHE_SECONDS, PUBLIC_CONTENT_TAG } from "@/lib/content-cache";
import { contentRevisionStatement } from "@/lib/content-revisions";
import { getDatabase, type Database } from "@/lib/db";
import { usableMediaKind } from "@/lib/media-assets";
import { builtInBadge, customBadge, isBuiltInPartner, partnerContentSchema, type CustomPartner, type PartnerBadge, type PartnerContent } from "@/lib/partners";

// Partners staff added on the admin Blog screen (table partners, migration 0058), next to the built-in ones in lib/partners.ts. A blog
// post names its partner (blog_posts.partner_id), and the home page's Partners section shows the post with that partner's logo. Every
// change is one content revision (entity "partner") and one audit line, in the same transaction.

type Row = { id: string; content: unknown; updated_by: string; updated_at: string };

export async function listCustomPartners(db: Database): Promise<CustomPartner[]> {
  try {
    const rows = await db.prepare("SELECT id, content, updated_by, updated_at FROM partners ORDER BY created_at, id").all<Row>();
    return rows.results.flatMap((row) => {
      const parsed = partnerContentSchema.safeParse(row.content);
      return parsed.success ? [{ id: row.id, content: parsed.data, updatedBy: row.updated_by, updatedAt: row.updated_at }] : [];
    });
  } catch (error) {
    if ((error as { code?: string })?.code === "42P01") return [];
    throw error;
  }
}

const cachedPartners = unstable_cache(async (): Promise<CustomPartner[]> => {
  const db = await getDatabase();
  return db ? listCustomPartners(db) : [];
}, ["custom-partners"], { tags: [PUBLIC_CONTENT_TAG], revalidate: CONTENT_CACHE_SECONDS });

/** The logo (or name) to show for a partner id: a built-in partner, one staff added, or nothing when the id is unknown. */
export async function getPartnerBadges(): Promise<(id: string | null | undefined) => PartnerBadge | undefined> {
  let custom: CustomPartner[] = [];
  try { custom = await cachedPartners(); } catch (error) { console.error("[partners] Added partners unavailable", error); }
  const byId = new Map(custom.map((partner) => [partner.id, customBadge(partner)]));
  return (id) => !id ? undefined : isBuiltInPartner(id) ? builtInBadge(id) : byId.get(id);
}

/** True when the id is a built-in partner or one staff added. */
export async function partnerExists(db: Database, id: string): Promise<boolean> {
  return isBuiltInPartner(id) || Boolean(await db.prepare("SELECT 1 FROM partners WHERE id = ?").bind(id).first());
}

/** A readable problem with the logos (they must be finished uploads or built-in files), or null. */
export async function partnerLogoProblem(db: Database, content: PartnerContent): Promise<string | null> {
  for (const key of [content.logo, content.logoLight]) {
    if (key && await usableMediaKind(db, key) !== "image") return "Choose a logo that finished uploading.";
  }
  return null;
}

/** Creates, changes (`next` set) or deletes (`next` null) one added partner, with its revision and audit line. Run inside db.transaction. */
export async function writePartner(tx: Database, id: string, next: PartnerContent | null, actor: string, action: "partner_created" | "partner_saved" | "partner_deleted" | "partner_restored"): Promise<PartnerContent | null> {
  const row = await tx.prepare("SELECT content FROM partners WHERE id = ?").bind(id).first<{ content: PartnerContent }>();
  const before = row?.content ?? null;
  if (next === null) {
    await tx.prepare("DELETE FROM partners WHERE id = ?").bind(id).run();
  } else {
    await tx.prepare(
      `INSERT INTO partners (id, content, created_by, updated_by) VALUES (?, ?::jsonb, ?, ?)
       ON CONFLICT (id) DO UPDATE SET content = EXCLUDED.content, updated_by = EXCLUDED.updated_by, updated_at = CURRENT_TIMESTAMP`,
    ).bind(id, JSON.stringify(next), actor, actor).run();
  }
  await contentRevisionStatement(tx, "partner", id, before, next, actor).run();
  await tx.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, ?, 'partner', ?, ?)")
    .bind(actor, action, id, JSON.stringify({ before, after: next })).run();
  return before;
}
