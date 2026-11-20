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
    ];
  },
};
export default config;
