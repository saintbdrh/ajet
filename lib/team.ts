// The team shown in the "Our team" slider on the home page (Fleet section).
//
// Add one entry per person: their photo in public/img/team/ (or an uploaded media key), name and role in both languages.
// While the list is empty the slider shows neutral placeholder cards, so no name or role is ever invented.

import type { Locale } from "@/lib/i18n";

export type TeamMember = {
  id: string;
  /** "/img/team/<file>" or an uploaded media key. */
  photo: string;
  name: Record<Locale, string>;
  role: Record<Locale, string>;
};

export const team: TeamMember[] = [];

/** How many placeholder cards to show until real team members are added. */
export const TEAM_PLACEHOLDERS = 4;
