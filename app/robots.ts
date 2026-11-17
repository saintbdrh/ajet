import type { MetadataRoute } from "next";
import { publicSiteUrl } from "@/lib/site-url";

// Read PUBLIC_SITE_URL when the file is requested, not when the app is built. A build made without the
// setting (the Docker image, a Workers deploy) would otherwise publish "Disallow: /" for good.
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const url = publicSiteUrl();
  return url
    ? { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/mn/quote", "/en/quote", "/*?"] }, sitemap: new URL("/sitemap.xml", url).href }
    : { rules: { userAgent: "*", disallow: "/" } };
}
