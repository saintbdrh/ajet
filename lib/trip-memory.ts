// What a visitor already told us in this browser tab: where they fly, when, how many, and how to reach them.
//
// The home search bar, the journey planner and the request form each used to start empty, so choosing a place and then
// opening another request asked for it again. They now share this note. It lives in sessionStorage (this tab only, gone
// when the tab closes, never sent anywhere) and every read and write is safe when storage is blocked.

const KEY = "ajet-trip-v1";

export type TripMemory = {
  from?: string; to?: string;
  fromLat?: number; fromLng?: number; toLat?: number; toLng?: number;
  date?: string; time?: string; pax?: string; roundTrip?: boolean;
  name?: string; phone?: string; email?: string; org?: string;
};

const text = (value: unknown, max = 120) => (typeof value === "string" && value.trim() ? value.trim().slice(0, max) : undefined);
const coordinate = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : undefined);
const today = () => new Date().toISOString().slice(0, 10);

/** The saved note, cleaned: unknown or malformed values are dropped, and a date that has passed is forgotten. */
export function readTrip(): TripMemory {
  try {
    const raw = JSON.parse(window.sessionStorage.getItem(KEY) ?? "{}") as Record<string, unknown> | null;
    if (!raw || typeof raw !== "object") return {};
    const date = text(raw.date, 10);
    const time = text(raw.time, 5);
    const pax = text(raw.pax, 3);
    return {
      from: text(raw.from), to: text(raw.to),
      fromLat: coordinate(raw.fromLat), fromLng: coordinate(raw.fromLng), toLat: coordinate(raw.toLat), toLng: coordinate(raw.toLng),
      date: date && /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= today() ? date : undefined,
      time: time && /^\d{2}:\d{2}$/.test(time) ? time : undefined,
      pax: pax && /^\d{1,3}$/.test(pax) ? pax : undefined,
      roundTrip: typeof raw.roundTrip === "boolean" ? raw.roundTrip : undefined,
      name: text(raw.name), phone: text(raw.phone, 40), email: text(raw.email, 160), org: text(raw.org),
    };
  } catch {
    return {};
  }
}

/** Adds to the note. A key set to undefined is forgotten. */
export function saveTrip(patch: TripMemory) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify({ ...readTrip(), ...patch }));
  } catch { /* storage blocked: the form simply starts empty next time */ }
}

/** After a request was sent: the trip is done, but the visitor's own details stay for the next one. */
export function forgetTrip() {
  const { name, phone, email, org } = readTrip();
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify({ name, phone, email, org }));
  } catch { /* ignore */ }
}
