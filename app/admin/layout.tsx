import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../tokens.css";
import "../globals.css";
import "../premium.css";
import "../admin-workspace.css";
import "@fontsource/manrope/latin-400.css";
import "@fontsource/manrope/latin-600.css";
import "@fontsource/manrope/cyrillic-400.css";
import "@fontsource/manrope/cyrillic-600.css";
import "@fontsource/manrope/latin-700.css";
import "@fontsource/manrope/cyrillic-700.css";
import "leaflet/dist/leaflet.css";
import "../dashboard.css";

// The admin opens in Mongolian; AdminDashboard keeps <html lang> in step with the language switch and renders the tab
// title for the open screen. Staff pages are never indexed.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="mn">
      <body>{children}</body>
    </html>
  );
}
