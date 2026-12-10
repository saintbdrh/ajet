"use client";

import { useEffect, useState } from "react";
import { helicoptersNeeded } from "@/lib/flight-locations";

// The days the booking calendars grey out (not enough helicopters free for the group: one for up to 8 people, both for 9 to 16),
// from /api/availability. Fetched for the months on screen; while loading or on error nothing is greyed out, and the quote API
// still refuses a full day.
const cache = new Map<string, Promise<string[]>>();

function load(from: string, to: string, needed: number): Promise<string[]> {
  const key = `${from}:${to}:${needed}`;
  let pending = cache.get(key);
  if (!pending) {
    pending = fetch(`/api/availability?from=${from}&to=${to}&pax=${needed > 1 ? 9 : 1}`)
      .then((response) => response.json() as Promise<{ ok?: boolean; unavailable?: string[] }>)
      .then((value) => (value.ok && Array.isArray(value.unavailable) ? value.unavailable : []))
      .catch(() => { cache.delete(key); return []; });
    cache.set(key, pending);
  }
  return pending;
}

/** Unavailable days between `from` and `to` (YYYY-MM-DD) for a group of `passengers`, as a set; empty until loaded or unset. */
export function useUnavailableDays(from: string | null, to: string | null, passengers = 1): Set<string> {
  const needed = helicoptersNeeded(passengers);
  const [days, setDays] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    if (!from || !to) return;
    let cancelled = false;
    load(from, to, needed).then((list) => { if (!cancelled) setDays(new Set(list)); });
    return () => { cancelled = true; };
  }, [from, to, needed]);
  return days;
}
