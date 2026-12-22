// Blog posts: the shapes and the input check shared by the admin Blog screen, its API and the public cards (browser-safe, no
// database imports). The database side is lib/blog.ts; the table is blog_posts (migration 0034).
import { z } from "zod";
import type { PartnerId } from "@/lib/partners";

/** A post as the admin screen edits it. */
export type BlogPost = {
  id: string;
  titleMn: string; titleEn: string;
  bodyMn: string; bodyEn: string;
  imageKey: string | null; focalX: number; focalY: number; altMn: string; altEn: string;
  published: boolean; publishedAt: string | null;
  updatedBy: string; updatedAt: string;
};

/** A published post in one language, as the public cards show it. */
export type PublicBlogPost = {
  id: string; title: string; body: string; date: string | null;
  image: { src: string; alt: string; objectPosition: string } | null;
  /** The partner a post is about, shown with its logo (lib/partners.ts partnerPosts). */
  partner?: PartnerId;
};

export const BLOG_TITLE_MAX = 140;
export const BLOG_BODY_MAX = 8000;

export const blogFields = z.object({
  titleMn: z.string().trim().min(1, "Write the title in Mongolian.").max(BLOG_TITLE_MAX),
  titleEn: z.string().trim().min(1, "Write the title in English.").max(BLOG_TITLE_MAX),
  bodyMn: z.string().trim().max(BLOG_BODY_MAX),
  bodyEn: z.string().trim().max(BLOG_BODY_MAX),
  imageKey: z.string().trim().min(1).max(300).nullable(),
  focalX: z.number().int().min(0).max(100),
  focalY: z.number().int().min(0).max(100),
  altMn: z.string().trim().max(200),
  altEn: z.string().trim().max(200),
  published: z.boolean(),
}).refine((value) => !value.published || (value.bodyMn && value.bodyEn), "Write the text in both languages before publishing.");

export type BlogFields = z.infer<typeof blogFields>;

/** The body as paragraphs: a blank line starts a new one. */
export const paragraphs = (body: string) => body.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
