import { unstable_cache } from "next/cache";
import { CONTENT_CACHE_SECONDS, PUBLIC_CONTENT_TAG } from "@/lib/content-cache";
import { contentRevisionStatement } from "@/lib/content-revisions";
import { getDatabase, type Database } from "@/lib/db";
import { homeCardLists, homeCardSchemas, type HomeCard, type HomeCardList } from "@/lib/home-cards";
import { usableMediaKind } from "@/lib/media-assets";

// The cards staff added to the home page (table home_cards, migration 0058; shapes in lib/home-cards.ts). Visitors read them through
// the public-content cache; every admin change is one content revision (entity "card", id = the card) and one audit line, in the same
// transaction. Without a database, or before the migration, there are none and the home page shows its built-in cards.

type Row = { id: string; list: string; content: unknown; updated_by: string; updated_at: string };

/** A row as a card, or null when its list or content no longer passes the checks (it is then left out rather than breaking the page). */
function cardFromRow(row: Row): HomeCard | null {
  if (!(homeCardLists as readonly string[]).includes(row.list)) return null;
  const list = row.list as HomeCardList;
  const parsed = homeCardSchemas[list].safeParse(row.content);
  return parsed.success ? { id: row.id, list, content: parsed.data, updatedBy: row.updated_by, updatedAt: row.updated_at } as HomeCard : null;
}

export async function listHomeCards(db: Database): Promise<HomeCard[]> {
  try {
    const rows = await db.prepare("SELECT id, list, content, updated_by, updated_at FROM home_cards ORDER BY created_at, id").all<Row>();
    return rows.results.flatMap((row) => cardFromRow(row) ?? []);
  } catch (error) {
    if ((error as { code?: string })?.code === "42P01") return [];
    throw error;
  }
}

const cachedCards = unstable_cache(async (): Promise<HomeCard[]> => {
  const db = await getDatabase();
  return db ? listHomeCards(db) : [];
}, ["home-cards"], { tags: [PUBLIC_CONTENT_TAG], revalidate: CONTENT_CACHE_SECONDS });

/** The added cards of each list, oldest first (a new card comes after the cards an editor already arranged). */
export async function getHomeCards(): Promise<{ [L in HomeCardList]: HomeCard<L>[] }> {
  let cards: HomeCard[] = [];
  try { cards = await cachedCards(); } catch (error) { console.error("[home-cards] Added cards unavailable", error); }
  return {
    destinations: cards.filter((card): card is HomeCard<"destinations"> => card.list === "destinations"),
    stats: cards.filter((card): card is HomeCard<"stats"> => card.list === "stats"),
    highlights: cards.filter((card): card is HomeCard<"highlights"> => card.list === "highlights"),
  };
}

type Snapshot = { list: HomeCardList; content: unknown } | null;

async function readSnapshot(db: Database, id: string): Promise<Snapshot> {
  const row = await db.prepare("SELECT list, content FROM home_cards WHERE id = ?").bind(id).first<{ list: HomeCardList; content: unknown }>();
  return row ? { list: row.list, content: row.content } : null;
}

/**
 * Creates, changes (`next` set) or deletes (`next` null) one card, with its revision and audit line. Run inside db.transaction.
 * Returns the state before, or throws "not found" when changing a card that does not exist.
 */
export async function writeHomeCard(tx: Database, id: string, next: Snapshot, actor: string, action: "home_card_created" | "home_card_saved" | "home_card_deleted" | "home_card_restored"): Promise<Snapshot> {
  const before = await readSnapshot(tx, id);
  if (next === null) {
    await tx.prepare("DELETE FROM home_cards WHERE id = ?").bind(id).run();
  } else {
    await tx.prepare(
      `INSERT INTO home_cards (id, list, content, created_by, updated_by) VALUES (?, ?, ?::jsonb, ?, ?)
       ON CONFLICT (id) DO UPDATE SET content = EXCLUDED.content, updated_by = EXCLUDED.updated_by, updated_at = CURRENT_TIMESTAMP`,
    ).bind(id, next.list, JSON.stringify(next.content), actor, actor).run();
  }
  await contentRevisionStatement(tx, "card", id, before, next, actor).run();
  await tx.prepare("INSERT INTO admin_audit_log (actor, action, entity, entity_id, detail) VALUES (?, ?, 'home_card', ?, ?)")
    .bind(actor, action, id, JSON.stringify({ before, after: next })).run();
  return before;
}

/** The content checked for its list, with a readable first problem. */
export async function checkCardContent(list: HomeCardList, raw: unknown): Promise<{ content: unknown } | { error: string }> {
  const parsed = homeCardSchemas[list].safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const where = issue?.path.join(" › ");
    return { error: issue ? `${where ? `${where}: ` : ""}${issue.message}` : "Check the card." };
  }
  if ("imageKey" in parsed.data) {
    const db = await getDatabase();
    if (db && await usableMediaKind(db, parsed.data.imageKey) !== "image") return { error: "Choose a photo that finished uploading." };
  }
  return { content: parsed.data };
}
