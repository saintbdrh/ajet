"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { fold, MAX_PASSENGERS, nightNote, SEATS_PER_HELICOPTER } from "@/lib/flight-locations";
import MapPicker, { formatPoint, type MapPoint } from "@/components/MapPicker";
import { allAreaPoints, areaPoints } from "@/lib/place-points";
import type { PlannerPoint } from "@/lib/planner";
import { readTrip, saveTrip } from "@/lib/trip-memory";
import { useUnavailableDays } from "@/lib/use-unavailable-days";

// The home booking bar, from the designer's "Ajet booking controls" canvas: a pill bar with From, To, Dates and Passengers, a swap
// button, and one picker at a time (places with search, a two-month calendar with a time of day, passenger and bag counters).
// The place picker offers the planner's places, the capital, the 21 aimags with their soums and districts (lib/place-points.ts), and
// any point the visitor marks on a map; points that are not planner places go to the team with their coordinates in the note.
// On a desktop the picker opens under the bar; on a phone it is a bottom sheet that moves on to the next step by itself.
// "Request a quote" opens the request page with the route, the dates and the party filled in; the team confirms everything.

type Panel = "from" | "to" | "date" | "pax" | null;
export type Pax = { adults: number; children: number; infants: number; bags: number };
/** What the bar currently holds, for a page that builds on it (the booking page). Dates are YYYY-MM-DD. */
export type BookingTrip = {
  from: PlannerPoint | null; to: PlannerPoint | null; roundTrip: boolean; dep: string | null; ret: string | null;
  slot: string; seats: number; pax: Pax; extraNote: string;
};
/** Choices that arrive with the link (a planner route, a destination), applied over what this tab remembers. Names match places. */
export type BookingInitial = { from?: string; to?: string; date?: string; roundTrip?: boolean; pax?: number };
const DAY = 86_400_000;
const SLOTS = ["morning", "midday", "afternoon"] as const;
type Slot = (typeof SLOTS)[number];

const text = {
  en: {
    label: "Plan your flight", oneWay: "One way", ret: "Return", trip: "Trip type", from: "From", to: "To", dates: "Dates", pax: "Passengers",
    choose: "Choose", whereTo: "Where to?", departurePoint: "Departure point", addDates: "Add dates", pickDeparture: "Pick a departure day", pickReturn: "Now pick the return day",
    returnQ: "return?", sameDay: "Same-day return", night: "night", nights: "nights", departure: "departure", request: "Request a quote", swap: "Swap departure and destination",
    flyFrom: "Fly from", flyTo: "Fly to", search: "Place, aimag or soum", base: "Departure base", destinations: "Destinations", otherDest: "Destination", otherDep: "Departure",
    noMatch: "No saved place matches", noMatchTail: "Describe your landing site in the quote request and the team will check it.",
    areas: "Aimags and the capital", back: "All aimags", soums: "soums", districts: "districts", onMap: "Choose on the map", coords: "Coordinates",
    mapName: "Name of the place (optional)", mapNamePh: "For example: Field by the river", mapUse: "Use this point", mapPoint: "Point on the map", cancel: "Cancel",
    needPoint: "Tap the map to choose a point.", mapNote: "A point on the map is not an approved landing site. Our team checks where we can land.",
    chooseDates: "Choose dates", prev: "Previous month", next: "Next month", depart: "Depart", clear: "Clear dates", nextPax: "Next: passengers",
    morning: "Morning", midday: "Midday", afternoon: "Afternoon", passengersBags: "Passengers and baggage", done: "Done", weights: "Final weights are confirmed with your quote.",
    larger: "Larger group? Add a note to your quote request and the team will plan the aircraft.", both: "More than 8 people: your group flies in both of our helicopters (8 seats each).", close: "Close", step: "Step", of: "of",
    adults: "Adults", adultsHint: "Age 12 and over", children: "Children", childrenHint: "Age 2 to 11", infants: "Infants", infantsHint: "Under 2", bags: "Checked bags", bagsHint: "For the whole group",
    passenger: "passenger", passengers: "passengers", adult: "adult", adultsWord: "adults", child: "child", childrenWord: "children", infant: "infant", infantsWord: "infants", bag: "bag", bagsWord: "bags",
    fewer: "One fewer", more: "One more", months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    mon: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], wd: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], wdShort: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"], today: "today",
    extra: (ret: string, slot: string, p: Pax) => `Preferred time: ${slot}.${ret ? ` Return date: ${ret}.` : ""} Adults ${p.adults}, children ${p.children}, infants ${p.infants}, checked bags ${p.bags}.`,
  },
  mn: {
    label: "Нислэгээ төлөвлөх", oneWay: "Нэг тийш", ret: "Буцах", trip: "Нислэгийн төрөл", from: "Хаанаас", to: "Хаашаа", dates: "Огноо", pax: "Зорчигч",
    choose: "Сонгох", whereTo: "Хаашаа нисэх вэ?", departurePoint: "Хөөрөх цэг", addDates: "Огноо нэмэх", pickDeparture: "Нисэх өдрөө сонгоно уу", pickReturn: "Одоо буцах өдрөө сонгоно уу",
    returnQ: "буцах?", sameDay: "Тэр өдөртөө буцна", night: "шөнө", nights: "шөнө", departure: "хөөрөлт", request: "Үнийн санал авах", swap: "Хаанаас, хаашаа солих",
    flyFrom: "Хаанаас нисэх", flyTo: "Хаашаа нисэх", search: "Газар, аймаг, сум", base: "Хөөрөх бааз", destinations: "Очих газрууд", otherDest: "Очих газар", otherDep: "Хөөрөх газар",
    noMatch: "Хадгалсан газар олдсонгүй:", noMatchTail: "Буух талбайгаа хүсэлтдээ тайлбарлавал манай баг шалгана.",
    areas: "Аймаг, нийслэл", back: "Бүх аймаг", soums: "сум", districts: "дүүрэг", onMap: "Газрын зураг дээрээс сонгох", coords: "Координат",
    mapName: "Байршлын нэр (заавал биш)", mapNamePh: "Жишээ: Голын эрэг дээрх талбай", mapUse: "Энэ цэгийг сонгох", mapPoint: "Газрын зураг дээрх цэг", cancel: "Болих",
    needPoint: "Газрын зураг дээр цэгээ сонгоно уу.", mapNote: "Сонгосон цэг нь баталгаажсан буух талбай биш. Буух боломжийг манай баг шалгана.",
    chooseDates: "Огноо сонгох", prev: "Өмнөх сар", next: "Дараагийн сар", depart: "Хөөрөх", clear: "Огноо арилгах", nextPax: "Дараах: зорчигч",
    morning: "Өглөө", midday: "Үд дунд", afternoon: "Үдээс хойш", passengersBags: "Зорчигч ба ачаа", done: "Болсон", weights: "Эцсийн жинг үнийн саналаар баталгаажуулна.",
    larger: "Том бүлэг үү? Хүсэлтдээ тэмдэглэл нэмбэл манай баг нисдэг тэргийг төлөвлөнө.", both: "8-аас олон хүн: та манай хоёр нисдэг тэргээр хоёуланг нь ашиглан нисэнэ (тус бүр 8 суудалтай).", close: "Хаах", step: "Алхам", of: "/",
    adults: "Насанд хүрэгч", adultsHint: "12 ба түүнээс дээш нас", children: "Хүүхэд", childrenHint: "2–11 нас", infants: "Нярай", infantsHint: "2-оос доош нас", bags: "Ачаа", bagsHint: "Бүх бүлгийн",
    passenger: "зорчигч", passengers: "зорчигч", adult: "насанд хүрэгч", adultsWord: "насанд хүрэгч", child: "хүүхэд", childrenWord: "хүүхэд", infant: "нярай", infantsWord: "нярай", bag: "ачаа", bagsWord: "ачаа",
    fewer: "Нэгээр цөөлөх", more: "Нэгээр нэмэх", months: ["1-р сар", "2-р сар", "3-р сар", "4-р сар", "5-р сар", "6-р сар", "7-р сар", "8-р сар", "9-р сар", "10-р сар", "11-р сар", "12-р сар"],
    mon: ["1 сар", "2 сар", "3 сар", "4 сар", "5 сар", "6 сар", "7 сар", "8 сар", "9 сар", "10 сар", "11 сар", "12 сар"], wd: ["Ня", "Да", "Мя", "Лх", "Пү", "Ба", "Бя"], wdShort: ["Да", "Мя", "Лх", "Пү", "Ба", "Бя", "Ня"], today: "өнөөдөр",
    extra: (ret: string, slot: string, p: Pax) => `Хүссэн цаг: ${slot}.${ret ? ` Буцах өдөр: ${ret}.` : ""} Насанд хүрэгч ${p.adults}, хүүхэд ${p.children}, нярай ${p.infants}, ачаа ${p.bags}.`,
  },
} as const;

const startOfDay = (time: number) => { const d = new Date(time); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const iso = (time: number) => { const d = new Date(time); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const norm = (value: string) => value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function Icon({ name }: { name: "pin" | "swap" | "search" | "check" | "prev" | "next" | "plus" | "minus" | "arrow" | "close" | "home" | "target" | "area" }) {
  const paths: Record<string, string> = {
    pin: "M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11zM12 7.7a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6z",
    swap: "M7 4l-4 4 4 4M3 8h14M17 20l4-4-4-4M21 16H7", search: "M20 20l-3.5-3.5M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z", check: "M5 12.5l4.5 4.5L19 7.5",
    prev: "M15 6l-6 6 6 6", next: "M9 6l6 6-6 6", plus: "M5 12h14M12 5v14", minus: "M5 12h14", arrow: "M5 12h14M13 6l6 6-6 6", close: "M6 6l12 12M18 6L6 18",
    home: "M3 21h18M5 21V8l7-4 7 4v13M9.5 10v6M14.5 10v6M9.5 13h5",
    target: "M12 3v3M12 18v3M3 12h3M18 12h3M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z", area: "M4 6.5 9 4l6 2.5L20 4v13.5L15 20l-6-2.5L4 20zM9 4v13.5M15 6.5V20",
  };
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}

export default function HeroBooking({ locale, places, seatLimit = MAX_PASSENGERS, initial, onTripChange, continueLabel, onContinue }: {
  locale: Locale; places: PlannerPoint[]; seatLimit?: number; initial?: BookingInitial;
  /** Called whenever a choice changes, so the page can show a summary and send the request itself. */
  onTripChange?: (trip: BookingTrip) => void;
  /** With these, the gold button continues on this page instead of opening the request page. */
  continueLabel?: string; onContinue?: () => void;
}) {
  const t = text[locale];
  const router = useRouter();
  // The one-way / return choice was removed (client brief 1.2): one departure day; the departure starts empty (1.1).
  const [trip] = useState<"return" | "oneway">("oneway");
  const [open, setOpen] = useState<Panel>(null);
  const [fromId, setFromId] = useState("");
  const [toId, setToId] = useState("");
  const [dep, setDep] = useState<number | null>(null);
  const [ret, setRet] = useState<number | null>(null);
  const [offset, setOffset] = useState(0);
  const [slot, setSlot] = useState<Slot>("morning");
  const [pax, setPax] = useState<Pax>({ adults: 1, children: 0, infants: 0, bags: 0 });
  const [q, setQ] = useState("");
  const [today, setToday] = useState(0);
  const [area, setArea] = useState<string | null>(null);
  const [custom, setCustom] = useState<PlannerPoint[]>([]);
  const mapPoints = useRef(0);
  const [mapMode, setMapMode] = useState<null | { point: MapPoint | null; name: string; error: boolean }>(null);
  const areas = useMemo(() => areaPoints(locale), [locale]);
  const extraPoints = useMemo(() => allAreaPoints(locale), [locale]);
  const known = useMemo(() => new Map([...places, ...extraPoints, ...custom].map((point) => [point.id, point])), [places, extraPoints, custom]);
  const plannerIds = useMemo(() => new Set(places.map((place) => place.id)), [places]);

  // Today's date and what the visitor already chose in this tab (another request, the planner), once the page is on screen.
  useEffect(() => {
    setToday(startOfDay(Date.now()));
    const memory = readTrip();
    // A remembered place is a planner place, an aimag or soum, or else a map point (when its coordinates were remembered too).
    const restored: PlannerPoint[] = [];
    const byName = (name: string | undefined, lat: number | undefined, lng: number | undefined, key: string) => {
      if (!name) return undefined;
      const found = places.find((place) => place.name === name) ?? extraPoints.find((place) => place.name === name);
      if (found || lat === undefined || lng === undefined) return found;
      const point = { id: `custom-${key}`, name, lat, lng };
      restored.push(point);
      return point;
    };
    const from = byName(memory.from, memory.fromLat, memory.fromLng, "memory-from");
    const to = byName(memory.to, memory.toLat, memory.toLng, "memory-to");
    if (restored.length) setCustom(restored);
    if (from) setFromId(from.id);
    if (to && to.id !== from?.id) setToId(to.id);
    if (memory.date) setDep(startOfDay(new Date(`${memory.date}T00:00:00`).getTime()));
    if (memory.pax) setPax((current) => ({ ...current, adults: Math.min(Math.max(Number(memory.pax) || 1, 1), seatLimit) }));
    // A route that came with the link wins over what the tab remembers.
    if (initial) {
      const named = (name?: string) => (name ? places.find((place) => place.name === name) ?? extraPoints.find((place) => place.name === name) : undefined);
      const linkFrom = named(initial.from);
      const linkTo = [named(initial.to)].find((place) => place && place.id !== (linkFrom ?? from)?.id);
      if (linkFrom) setFromId(linkFrom.id);
      if (linkTo) setToId(linkTo.id);
      if (initial.date && /^\d{4}-\d{2}-\d{2}$/.test(initial.date)) setDep(startOfDay(new Date(`${initial.date}T00:00:00`).getTime()));
      if (initial.pax) setPax((current) => ({ ...current, adults: Math.min(Math.max(Math.round(initial.pax ?? 1), 1), seatLimit), children: 0, infants: 0 }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [places, seatLimit]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(null); setQ(""); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const seats = pax.adults + pax.children + pax.infants;
  const from = known.get(fromId) ?? null;
  const to = known.get(toId) ?? null;
  const fmt = (time: number) => { const d = new Date(time); return `${t.wd[d.getDay()]} ${d.getDate()} ${t.mon[d.getMonth()]}`; };
  const slotLabel = t[slot];
  const nights = dep && ret ? Math.round((ret - dep) / DAY) : 0;

  let dateValue: string, dateHint: string;
  if (!dep) { dateValue = t.addDates; dateHint = t.pickDeparture; }
  else if (trip === "return") {
    dateValue = `${fmt(dep)} – ${ret ? fmt(ret) : t.returnQ}`;
    dateHint = ret ? `${nights === 0 ? t.sameDay : `${nights} ${nights === 1 ? t.night : t.nights}`} · ${slotLabel}` : t.pickReturn;
  } else { dateValue = fmt(dep); dateHint = `${slotLabel} ${t.departure}`; }
  const word = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const paxParts = [word(pax.adults, t.adult, t.adultsWord)];
  if (pax.children) paxParts.push(word(pax.children, t.child, t.childrenWord));
  if (pax.infants) paxParts.push(word(pax.infants, t.infant, t.infantsWord));
  paxParts.push(word(pax.bags, t.bag, t.bagsWord));

  function remember(next: { from?: PlannerPoint | null; to?: PlannerPoint | null; dep?: number | null; seats?: number }) {
    const f = next.from === undefined ? from : next.from;
    const d = next.to === undefined ? to : next.to;
    const date = next.dep === undefined ? dep : next.dep;
    saveTrip({ from: f?.name, fromLat: f?.lat, fromLng: f?.lng, to: d?.name, toLat: d?.lat, toLng: d?.lng, date: date ? iso(date) : undefined, pax: String(next.seats ?? seats) });
  }

  function pickPlace(target: "from" | "to", point: PlannerPoint) {
    if (target === "from") { setFromId(point.id); remember({ from: point }); setOpen("to"); } else { setToId(point.id); remember({ to: point }); setOpen("date"); }
    setQ(""); setArea(null); setMapMode(null);
  }
  function chooseMapPoint(target: "from" | "to") {
    if (!mapMode?.point) { setMapMode((current) => current && { ...current, error: true }); return; }
    const name = mapMode.name.trim().slice(0, 120);
    const point = { id: `custom-map-${++mapPoints.current}`, name: name.length >= 2 ? name : `${t.mapPoint} (${formatPoint(mapMode.point)})`, lat: mapMode.point.lat, lng: mapMode.point.lng };
    setCustom((list) => [...list.slice(-3), point]);
    pickPlace(target, point);
  }
  function pickDate(time: number) {
    if (trip === "oneway") { setDep(time); setRet(null); remember({ dep: time }); return; }
    if (!dep || ret || time < dep) { setDep(time); setRet(null); remember({ dep: time }); } else setRet(time);
  }
  function bump(key: keyof Pax, delta: number) {
    const next = { ...pax, [key]: pax[key] + delta };
    setPax(next);
    remember({ seats: next.adults + next.children + next.infants });
  }
  function swap() { setFromId(toId); setToId(fromId); remember({ from: to, to: from }); }
  // Opening or leaving an aimag starts its list from the top (the panel scrolls on wide screens, its body on phones).
  function drill(event: React.MouseEvent<HTMLElement>, code: string | null) {
    setArea(code);
    const panel = event.currentTarget.closest(".hb-panel");
    for (const box of [panel, panel?.querySelector(".hb-panel__body")]) box?.scrollTo({ top: 0 });
  }
  function toggle(panel: Exclude<Panel, null>) { setOpen(open === panel ? null : panel); setQ(""); setArea(null); setMapMode(null); }
  function close() { setOpen(null); setQ(""); setArea(null); setMapMode(null); }

  // Points that are not planner places (an aimag, a soum, a map point) reach the team with their coordinates.
  const coordinateNote = [from, to].filter((point): point is PlannerPoint => !!point && !plannerIds.has(point.id))
    .map((point) => `${point.name}: ${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`).join("; ");
  const noteTail = coordinateNote ? ` ${t.coords}: ${coordinateNote}.` : "";

  // Tell the page what the bar holds now (the booking page shows it in its summary and sends it with the request).
  useEffect(() => {
    if (!onTripChange) return;
    onTripChange({
      from, to, roundTrip: trip === "return", dep: dep ? iso(dep) : null, ret: trip === "return" && ret ? iso(ret) : null,
      slot: slotLabel, seats, pax, extraNote: t.extra(trip === "return" && ret ? iso(ret) : "", slotLabel, pax) + noteTail,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromId, toId, trip, dep, ret, slot, pax.adults, pax.children, pax.infants, pax.bags]);

  function submit() {
    if (!from) { setOpen("from"); return; }
    if (!to) { setOpen("to"); return; }
    if (onContinue) { close(); onContinue(); return; }
    const query = new URLSearchParams({
      service: "charter", planner: "1", from: from.name, to: to.name,
      fromLat: String(from.lat), fromLng: String(from.lng), toLat: String(to.lat), toLng: String(to.lng),
      roundTrip: String(trip === "return"), pax: String(Math.min(Math.max(seats, 1), MAX_PASSENGERS)), waiting: "0", date: dep ? iso(dep) : "",
      extra: t.extra(trip === "return" && ret ? iso(ret) : "", slotLabel, pax) + noteTail,
    });
    router.push(`/${locale}/quote?${query}`);
  }

  const placeTarget: "from" | "to" = open === "to" ? "to" : "from";
  const otherId = placeTarget === "from" ? toId : fromId;
  const needle = fold(q.trim());
  const matches = useMemo(() => places.filter((place) => !needle || fold(place.name).includes(needle)), [places, needle]);
  // A search also lists the aimags, soums and districts it matches (at most 40).
  const areaMatches = useMemo(() => (needle ? extraPoints.filter((place) => fold(place.name).includes(needle)).slice(0, 40) : []), [extraPoints, needle]);
  const drilled = area && !needle ? areas.find((item) => item.area.code === area) : undefined;
  const bases = matches.filter((place) => place.id === places[0]?.id);
  const destinations = matches.filter((place) => place.id !== places[0]?.id);

  const placeRow = (place: PlannerPoint) => {
    const current = place.id === (placeTarget === "from" ? fromId : toId);
    const disabled = place.id === otherId;
    return (
      <button key={place.id} type="button" className="hb-opt" data-current={current} disabled={disabled} onClick={() => pickPlace(placeTarget, place)}>
        <span className="hb-opt__icon"><Icon name={place.id === places[0]?.id ? "home" : plannerIds.has(place.id) ? "pin" : "area"} /></span>
        <span className="hb-opt__text"><span>{place.name}</span></span>
        {disabled && <span className="hb-opt__note">{placeTarget === "from" ? t.otherDest : t.otherDep}</span>}
        {current && <Icon name="check" />}
      </button>
    );
  };

  const baseDay = today || 0;
  const months = [0, 1].map((i) => {
    const anchor = baseDay ? new Date(baseDay) : new Date(2000, 0, 1);
    const first = new Date(anchor.getFullYear(), anchor.getMonth() + offset + i, 1);
    const y = first.getFullYear(), m = first.getMonth();
    return { y, m, lead: (first.getDay() + 6) % 7, days: new Date(y, m + 1, 0).getDate() };
  });
  // Days without enough free helicopters for this group (both for 9 to 16 people) are greyed out (/api/availability).
  const unavailable = useUnavailableDays(baseDay ? iso(new Date(months[0].y, months[0].m, 1).getTime()) : null,
    baseDay ? iso(new Date(months[1].y, months[1].m, months[1].days).getTime()) : null, seats);

  const steps: Exclude<Panel, null>[] = ["from", "to", "date", "pax"];
  const stepIndex = open ? steps.indexOf(open) : 0;
  const sheetTitle = open === "from" ? t.flyFrom : open === "to" ? t.flyTo : open === "date" ? t.chooseDates : t.passengersBags;

  const panelBody = (
    <>
      {(open === "from" || open === "to") && (
        <>
          {mapMode ? (
            <div className="hb-map">
              <MapPicker locale={locale} value={mapMode.point} places={places.map(({ name, lat, lng }) => ({ name, lat, lng }))}
                onChange={(point) => setMapMode((current) => current && { ...current, point, error: false })} />
              {mapMode.error && <p className="hb-empty" role="alert">{t.needPoint}</p>}
              <label className="hb-map__name">{t.mapName}<input maxLength={120} value={mapMode.name} placeholder={t.mapNamePh} onChange={(event) => setMapMode({ ...mapMode, name: event.target.value })} /></label>
              <p className="hb-note">{t.mapNote}</p>
              <div className="hb-paxfoot">
                <button type="button" className="hb-link" onClick={() => setMapMode(null)}>{t.cancel}</button>
                <button type="button" className="hb-solid" onClick={() => chooseMapPoint(placeTarget)}>{t.mapUse}</button>
              </div>
            </div>
          ) : (
            <>
              <div className="hb-search">
                <Icon name="search" />
                <input type="search" autoComplete="off" value={q} onChange={(event) => setQ(event.target.value)} placeholder={t.search} aria-label={t.search} />
              </div>
              {drilled ? (
                <>
                  <button type="button" className="hb-opt hb-opt--back" onClick={(event) => drill(event, null)}>
                    <span className="hb-opt__icon"><Icon name="prev" /></span><span className="hb-opt__text"><span>{t.back}</span></span>
                  </button>
                  <p className="hb-group">{drilled.area[locale]}</p>
                  {drilled.centre && placeRow(drilled.centre)}
                  {drilled.subs.map(placeRow)}
                </>
              ) : (
                <>
                  {!needle && (
                    <button type="button" className="hb-opt hb-opt--map" onClick={() => setMapMode({ point: null, name: "", error: false })}>
                      <span className="hb-opt__icon"><Icon name="target" /></span><span className="hb-opt__text"><span>{t.onMap}</span></span><Icon name="next" />
                    </button>
                  )}
                  {bases.length > 0 && <><p className="hb-group">{t.base}</p>{bases.map(placeRow)}</>}
                  {destinations.length > 0 && <><p className="hb-group">{t.destinations}</p>{destinations.map(placeRow)}</>}
                  {needle ? (areaMatches.length > 0 && <><p className="hb-group">{t.areas}</p>{areaMatches.map(placeRow)}</>) : (
                    <>
                      <p className="hb-group">{t.areas}</p>
                      {areas.map((item) => (
                        <button key={item.area.code} type="button" className="hb-opt" onClick={(event) => drill(event, item.area.code)}>
                          <span className="hb-opt__icon"><Icon name="area" /></span>
                          <span className="hb-opt__text"><span>{item.area[locale]}</span><small>{item.subs.length} {item.area.kind === "capital" ? t.districts : t.soums}</small></span>
                          <Icon name="next" />
                        </button>
                      ))}
                    </>
                  )}
                  {matches.length === 0 && areaMatches.length === 0 && <p className="hb-empty">{t.noMatch} “{q}”. {t.noMatchTail}</p>}
                </>
              )}
            </>
          )}
        </>
      )}
      {open === "date" && (
        <>
          <div className="hb-months">
            <button type="button" className="hb-ghost hb-months__prev" aria-label={t.prev} disabled={offset <= 0} onClick={() => setOffset(Math.max(0, offset - 1))}><Icon name="prev" /></button>
            <button type="button" className="hb-ghost hb-months__next" aria-label={t.next} onClick={() => setOffset(offset + 1)}><Icon name="next" /></button>
            {months.map((month) => (
              <div className="hb-month" key={`${month.y}-${month.m}`}>
                <p>{t.months[month.m]} {month.y}</p>
                <div className="hb-days">
                  {t.wdShort.map((day) => <span className="hb-wd" key={day}>{day}</span>)}
                  {Array.from({ length: month.lead }, (_, index) => <span key={`l${index}`} />)}
                  {Array.from({ length: month.days }, (_, index) => {
                    const day = index + 1;
                    const time = new Date(month.y, month.m, day).getTime();
                    const past = today > 0 && time < today;
                    const full = unavailable.has(iso(time));
                    const end = time === dep || time === ret;
                    const ranged = trip === "return" && dep !== null && ret !== null && ret !== dep;
                    const inRange = ranged && time > dep && time < ret;
                    const edge = ranged ? (time === dep ? "start" : time === ret ? "end" : undefined) : undefined;
                    return (
                      <span className={`hb-cell${inRange ? " is-range" : ""}${edge ? ` is-${edge}` : ""}`} key={day}>
                        <button type="button" className={`hb-day${end ? " is-selected" : ""}${time === today ? " is-today" : ""}${full ? " is-booked" : ""}`} disabled={past || full} aria-pressed={end}
                          aria-label={`${t.wd[new Date(time).getDay()]} ${day} ${t.months[month.m]} ${month.y}${time === today ? `, ${t.today}` : ""}`} onClick={() => pickDate(time)}>{day}</button>
                      </span>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <p className="hb-note">{nightNote[locale]}</p>
          <div className="hb-datefoot">
            <div role="group" aria-label={t.depart} className="hb-slots">
              <span>{t.depart}</span>
              {SLOTS.map((id) => <button key={id} type="button" aria-pressed={slot === id} onClick={() => setSlot(id)}>{t[id]}</button>)}
            </div>
            <div className="hb-datefoot__actions">
              <button type="button" className="hb-link" onClick={() => { setDep(null); setRet(null); remember({ dep: null }); }}>{t.clear}</button>
              <button type="button" className="hb-solid" onClick={() => setOpen("pax")}>{t.nextPax}</button>
            </div>
          </div>
        </>
      )}
      {open === "pax" && (
        <>
          {([["adults", t.adults, t.adultsHint, 1, t.adult], ["children", t.children, t.childrenHint, 0, t.child], ["infants", t.infants, t.infantsHint, 0, t.infant], ["bags", t.bags, t.bagsHint, 0, t.bag]] as const).map(([key, label, hint, min, one]) => {
            const value = pax[key];
            const max = key === "bags" ? 30 : value + (seatLimit - seats);
            return (
              <div className="hb-count" key={key}>
                <div><span>{label}</span><small>{hint}</small></div>
                <div className="hb-count__controls">
                  <button type="button" aria-label={`${t.fewer} ${one}`} disabled={value <= min} onClick={() => bump(key, -1)}><Icon name="minus" /></button>
                  <output aria-live="polite">{value}</output>
                  <button type="button" aria-label={`${t.more} ${one}`} disabled={value >= max} onClick={() => bump(key, 1)}><Icon name="plus" /></button>
                </div>
              </div>
            );
          })}
          {seats > SEATS_PER_HELICOPTER && seats < seatLimit && <p className="hb-note">{t.both}</p>}
          {seats >= seatLimit && <p className="hb-note">{t.larger}</p>}
          <div className="hb-paxfoot"><small>{t.weights}</small><button type="button" className="hb-solid" onClick={close}>{t.done}</button></div>
        </>
      )}
    </>
  );

  const field = (panel: Exclude<Panel, null>, label: string, value: string, hint: string) => (
    <button type="button" className={`hb-field hb-field--${panel}`} data-active={open === panel} aria-expanded={open === panel} onClick={() => toggle(panel)}>
      <span className="hb-field__label">{label}</span>
      <span className="hb-field__value">{value}</span>
      <span className="hb-field__hint">{hint}</span>
    </button>
  );

  return (
    <div className="hb" aria-label={t.label}>
      {open && <button type="button" className="hb-scrim" tabIndex={-1} aria-label={t.close} onClick={close} />}
      <div className="hb-bar">
        {field("from", t.from, from ? from.name : t.choose, t.departurePoint)}
        <button type="button" className="hb-swap" aria-label={t.swap} onClick={swap}><Icon name="swap" /></button>
        {field("to", t.to, to ? to.name : t.choose, t.whereTo)}
        {field("date", t.dates, dateValue, dateHint)}
        {field("pax", t.pax, word(seats, t.passenger, t.passengers), paxParts.join(" · "))}
        <button type="button" className="hb-go" onClick={submit}>{continueLabel ?? t.request}<Icon name="arrow" /></button>
      </div>
      {open && (
        <div className={`hb-panel hb-panel--${open}`} role="dialog" aria-modal="false" aria-label={sheetTitle}>
          <div className="hb-panel__head">
            <div><span className="hb-panel__step">{t.step} {stepIndex + 1} {t.of} 4</span><h2>{sheetTitle}</h2></div>
            <button type="button" className="hb-panel__close" aria-label={t.close} onClick={close}><Icon name="close" /></button>
          </div>
          <div className="hb-panel__progress" aria-hidden="true">{steps.map((step, index) => <span key={step} data-on={index <= stepIndex} />)}</div>
          <div className="hb-panel__body">{panelBody}</div>
        </div>
      )}
    </div>
  );
}
