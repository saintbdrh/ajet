import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

initOpenNextCloudflareForDev();

const config: NextConfig = {
  allowedDevOrigins: (process.env.AJET_LAN_HOSTS ?? "").split(",").filter(Boolean),
  async redirects() {
    return [
      { source: "/", destination: "/mn", permanent: false },
      // Tour itineraries and destinations now live on the journey planner page.
      { source: "/:locale(mn|en)/destinations", destination: "/:locale/estimate#khagiin-khar", permanent: true },
    ];
  },
};
export default config;
