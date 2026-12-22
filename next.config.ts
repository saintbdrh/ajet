import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import { editorPreviewHeaders, securityHeaders } from "./lib/security-headers";

// NEXT_OUTPUT=standalone builds a self-contained Node server for Docker / VPS (see Dockerfile).
// The default build stays as it was for Cloudflare Workers (OpenNext) and local development.
const standalone = process.env.NEXT_OUTPUT === "standalone";
if (!standalone) initOpenNextCloudflareForDev();

const config: NextConfig = {
  ...(standalone ? { output: "standalone" as const } : {}),
  experimental: { agentUpgrade: "security" },
  poweredByHeader: false,
  allowedDevOrigins: (process.env.AJET_LAN_HOSTS ?? "").split(",").filter(Boolean),
  // pg loads pg-cloudflare only on Workers, so file tracing misses it and the OpenNext bundle
  // fails with "Could not resolve pg-cloudflare". Include it explicitly (harmless on Node).
  outputFileTracingIncludes: { "/**": ["./node_modules/pg-cloudflare/**/*"] },
  async headers() {
    return [
      { source: "/:path*", headers: [...securityHeaders] },
      { source: "/:locale(mn|en)/:path*", has: [
        { type: "query", key: "adminPreview", value: "1" },
        { type: "cookie", key: "ajet_edit", value: "1" },
      ], headers: editorPreviewHeaders },
    ];
  },
  async redirects() {
    return [
      { source: "/", destination: "/mn", permanent: false },
      // Tour itineraries and destinations now live on the journey planner page.
      { source: "/:locale(mn|en)/destinations", destination: "/:locale/estimate#khagiin-khar", permanent: true },
      // The lounge is a section of the home page and job openings are part of Work With Us (one page for each).
      { source: "/:locale(mn|en)/lounges", destination: "/:locale/lounge", permanent: true },
      { source: "/:locale(mn|en)/careers", destination: "/:locale/work", permanent: true },
      // The shop shows details and prices only; its cart was removed (December 2026).
      { source: "/:locale(mn|en)/shop/cart", destination: "/:locale/shop", permanent: true },
      // The car service is offered on the request form only.
      { source: "/:locale(mn|en)/services/guest-transfers", destination: "/:locale/quote?service=guest-transfers", permanent: false },
      // The older services overview's four pages were replaced by one page per service (December 2026); each goes to the closest new
      // one. /services itself is a page again (the December 2026 design).
      { source: "/:locale(mn|en)/services/charter", destination: "/:locale#charter", permanent: true },
      { source: "/:locale(mn|en)/services/catering", destination: "/:locale/services/special-events", permanent: true },
      { source: "/:locale(mn|en)/services/photography", destination: "/:locale/services/photo-film", permanent: true },
      { source: "/:locale(mn|en)/services/transfers", destination: "/:locale/services/resort-transfers", permanent: true },
    ];
  },
};
export default config;
