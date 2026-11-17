import type { MetadataRoute } from "next";
import { publicSiteUrl } from "@/lib/site-url";
import { sitemapEntries } from "@/lib/sitemap-paths";

// Built per request for the same reason as robots.ts: the site address is a runtime setting.
export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapEntries(publicSiteUrl());
}
