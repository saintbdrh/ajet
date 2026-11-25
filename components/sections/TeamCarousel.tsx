"use client";

import { useRef } from "react";
import type { Locale } from "@/lib/i18n";
import { mediaUrl } from "@/lib/media";
import { TEAM_PLACEHOLDERS, team } from "@/lib/team";
import { useAutoSlide } from "@/lib/use-auto-slide";

const text = {
  en: { label: "Our team", soon: "Team member", soonRole: "Profile coming soon" },
  mn: { label: "Манай баг", soon: "Багийн гишүүн", soonRole: "Танилцуулга удахгүй" },
} as const;

/** "Our team": one card per person (lib/team.ts), sliding on its own. Neutral placeholder cards until the real team is added. */
export default function TeamCarousel({ locale }: { locale: Locale }) {
  const t = text[locale];
  const track = useRef<HTMLUListElement>(null);
  useAutoSlide(track);
  const people = team.length
    ? team.map((member) => ({ id: member.id, photo: mediaUrl(member.photo), name: member.name[locale], role: member.role[locale] }))
    : Array.from({ length: TEAM_PLACEHOLDERS }, (_, index) => ({ id: `placeholder-${index}`, photo: "", name: t.soon, role: t.soonRole }));
  return (
    <ul ref={track} className="slide-track team-track" tabIndex={0} aria-label={t.label}>
      {people.map((person) => (
        <li key={person.id} className="team-card">
          {person.photo
            ? <img className="team-card__photo" src={person.photo} alt={person.name} width="600" height="750" loading="lazy" />
            : <div className="team-card__photo team-card__photo--empty" aria-hidden="true"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg></div>}
          <span className="team-card__name">{person.name}</span>
          <span className="team-card__role">{person.role}</span>
        </li>
      ))}
    </ul>
  );
}
