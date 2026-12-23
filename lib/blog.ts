import { unstable_cache } from "next/cache";
import { builtInBlogPosts } from "@/lib/blog-seed";
import { partnerPosts } from "@/lib/partners";
import { getPartnerBadges } from "@/lib/partners-store";
import type { BlogPost, PublicBlogPost } from "@/lib/blog-types";
import { CONTENT_CACHE_SECONDS, PUBLIC_CONTENT_TAG } from "@/lib/content-cache";
import { getDatabase, type Database } from "@/lib/db";
import type { Locale } from "@/lib/i18n";
import { mediaUrl } from "@/lib/media";
import { loc, zhBody } from "@/lib/zh";

// Blog posts from Postgres (table blog_posts, migration 0034). The admin Blog screen reads every post; visitors get the published
// ones, newest first, through the shared public-content cache (every admin save calls revalidatePublicContent()). Without a
// database the blog is simply empty.

type Row = {
  id: string; title_mn: string; title_en: string; body_mn: string; body_en: string;
  image_key: string | null; focal_x: number; focal_y: number; alt_mn: string; alt_en: string;
  published: number; published_at: string | null; updated_by: string; updated_at: string;
  /** Missing before migration 0058, which fills it in for the built-in partner posts (until then lib/partners.ts partnerPosts says). */
  partner_id?: string | null;
};

const postFromRow = (row: Row): BlogPost => ({
  id: row.id, titleMn: row.title_mn, titleEn: row.title_en, bodyMn: row.body_mn, bodyEn: row.body_en,
  imageKey: row.image_key, focalX: row.focal_x, focalY: row.focal_y, altMn: row.alt_mn, altEn: row.alt_en,
  published: row.published === 1, publishedAt: row.published_at, partnerId: row.partner_id === undefined ? partnerPosts[row.id] ?? null : row.partner_id, updatedBy: row.updated_by, updatedAt: row.updated_at,
});

/** Every post for the admin screen: drafts first by last change, then published ones by date. */
export async function listBlogPosts(db: Database): Promise<BlogPost[]> {
  const rows = await db.prepare(
    "SELECT * FROM blog_posts ORDER BY published ASC, COALESCE(published_at, updated_at) DESC",
  ).all<Row>();
  return rows.results.map(postFromRow);
}

export async function readBlogPost(db: Database, id: string): Promise<BlogPost | null> {
  const row = await db.prepare("SELECT * FROM blog_posts WHERE id = ?").bind(id).first<Row>();
  return row ? postFromRow(row) : null;
}

// Without a database, or before migration 0034 has created blog_posts (Postgres "undefined table", 42P01), the site shows the built-in
// helicopter posts (lib/blog-seed.ts; migration 0036 puts the same posts in the table). Once the table exists it alone decides.
const publishedPosts = unstable_cache(async (): Promise<BlogPost[]> => {
  const db = await getDatabase();
  if (!db) return builtInBlogPosts;
  try {
    const rows = await db.prepare("SELECT * FROM blog_posts WHERE published = 1 ORDER BY published_at DESC NULLS LAST, created_at DESC LIMIT 60").all<Row>();
    return rows.results.map(postFromRow);
  } catch (error) {
    if ((error as { code?: string })?.code === "42P01") return builtInBlogPosts;
    throw error;
  }
}, ["blog-posts"], { tags: [PUBLIC_CONTENT_TAG], revalidate: CONTENT_CACHE_SECONDS });

/** The published posts in one language. A database problem shows an empty blog rather than breaking the page. */
export async function getPublicBlogPosts(locale: Locale): Promise<PublicBlogPost[]> {
  let posts: BlogPost[];
  try { posts = await publishedPosts(); } catch (error) { console.error("[blog] Posts unavailable", error); return []; }
  const badge = await getPartnerBadges();
  // Chinese pages show the Chinese of the English post where lib/zh-phrases.ts has it (lib/zh.ts).
  const text = (mn: string, en: string) => loc({ mn, en }, locale);
  return posts.map((post) => {
    const title = text(post.titleMn, post.titleEn);
    return {
      id: post.id, title, body: zhBody(post.bodyMn, post.bodyEn, locale), date: post.publishedAt,
      image: post.imageKey ? { src: mediaUrl(post.imageKey), alt: text(post.altMn, post.altEn) || title, objectPosition: `${post.focalX}% ${post.focalY}%` } : null,
      partner: badge(post.partnerId),
    };
  });
}
