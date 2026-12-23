import { unstable_cache } from "next/cache";
import { z } from "zod";
import { CONTENT_CACHE_SECONDS, PUBLIC_CONTENT_TAG } from "@/lib/content-cache";
import { getDatabase, type Database } from "@/lib/db";
import type { Locale } from "@/lib/i18n";
import { loc } from "@/lib/zh";

/** The announcement banner (table site_banner, one row). Edited on the admin Banner screen. */
export type SiteBanner = {
  active: boolean; textMn: string; textEn: string; linkUrl: string; linkMn: string; linkEn: string;
  startsAt: string | null; endsAt: string | null; updatedBy: string; updatedAt: string | null;
};

const emptyBanner: SiteBanner = { active: false, textMn: "", textEn: "", linkUrl: "", linkMn: "", linkEn: "", startsAt: null, endsAt: null, updatedBy: "", updatedAt: null };

/** A site path ("/mn/quote") or an https address; never javascript: or protocol-relative links. */
const linkPattern = /^(\/[^/\\]|\/$|https:\/\/)/;
export const bannerFields = z.object({
  active: z.boolean(),
  textMn: z.string().trim().max(240),
  textEn: z.string().trim().max(240),
  linkUrl: z.string().trim().max(500).refine((value) => value === "" || linkPattern.test(value), "Use a site path such as /mn/quote or an https:// address."),
  linkMn: z.string().trim().max(60),
  linkEn: z.string().trim().max(60),
  startsAt: z.string().datetime({ offset: true }).nullable(),
  endsAt: z.string().datetime({ offset: true }).nullable(),
}).refine((value) => !value.active || (value.textMn && value.textEn), "Write the announcement in both languages before switching it on.")
  .refine((value) => !value.startsAt || !value.endsAt || Date.parse(value.startsAt) < Date.parse(value.endsAt), "The end must be after the start.");

type Row = {
  active: number; text_mn: string; text_en: string; link_url: string; link_mn: string; link_en: string;
  starts_at: string | null; ends_at: string | null; updated_by: string; updated_at: string;
};
const bannerFromRow = (row: Row | null): SiteBanner => row ? {
  active: row.active === 1, textMn: row.text_mn, textEn: row.text_en, linkUrl: row.link_url, linkMn: row.link_mn, linkEn: row.link_en,
  startsAt: row.starts_at, endsAt: row.ends_at, updatedBy: row.updated_by, updatedAt: row.updated_at,
} : emptyBanner;

export async function readBanner(db: Database): Promise<SiteBanner> {
  return bannerFromRow(await db.prepare("SELECT * FROM site_banner WHERE id = 1").first<Row>());
}

const getBanner = unstable_cache(async (): Promise<SiteBanner> => {
  const db = await getDatabase();
  return db ? readBanner(db) : emptyBanner;
}, ["site-banner"], { tags: [PUBLIC_CONTENT_TAG], revalidate: CONTENT_CACHE_SECONDS });

/** What visitors see now in this language, or null (switched off, outside its dates, or no text). */
export async function publicBanner(locale: Locale): Promise<{ text: string; linkUrl: string; linkLabel: string; version: string } | null> {
  let banner: SiteBanner;
  try { banner = await getBanner(); } catch (error) { console.error("[banner] Unavailable", error); return null; }
  const now = Date.now();
  if (!banner.active) return null;
  if (banner.startsAt && Date.parse(banner.startsAt) > now) return null;
  if (banner.endsAt && Date.parse(banner.endsAt) <= now) return null;
  const text = loc({ mn: banner.textMn, en: banner.textEn }, locale);
  if (!text) return null;
  return { text, linkUrl: banner.linkUrl, linkLabel: loc({ mn: banner.linkMn ?? "", en: banner.linkEn ?? "" }, locale), version: banner.updatedAt ?? "" };
}
