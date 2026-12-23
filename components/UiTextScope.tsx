"use client";

import type { ReactNode } from "react";
import type { Locale } from "@/lib/i18n";
import { applyUiText } from "@/lib/ui-text-registry";

/** Writes the saved wording of the dictionary strings ("All other text" on the admin Text screen) into the browser's copies of the
 * dictionaries before the page's client components render (lib/ui-text-registry.ts). The server does the same in getSiteText(). */
export default function UiTextScope({ locale, copy, children }: { locale: Locale; copy: Record<string, string>; children: ReactNode }) {
  if (locale !== "zh") applyUiText(locale, copy);
  return children;
}
