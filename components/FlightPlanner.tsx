"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import PlannerMap from "@/components/PlannerMap";
import { DateField, formatDate } from "@/components/DatePicker";
import { distanceKm, plannerCopy, plannerEnquiry, validCoordinates, type PlannerPoint } from "@/lib/planner";
import type { SiteText } from "@/lib/cms-fields";
import type { Locale } from "@/lib/i18n";
import { readTrip, saveTrip } from "@/lib/trip-memory";
import { MAX_PASSENGERS, SEATS_PER_HELICOPTER } from "@/lib/flight-locations";
import { COPIED_HOLD_MS, copyText, shake } from "@/lib/motion";
import { uiText } from "@/lib/ui-text";

type AircraftOption = { name: string; seats: number; image?: string };
export type PlannerJourney = { from: PlannerPoint; to: PlannerPoint; roundTrip: boolean; pax: string; waiting: string; date: string; aircraft: string };

export type PlannerText = Pick<SiteText, "plannerTitle">;
/** A named route from the Routes screen, shown as a suggestion; `from` and `to` are planner place ids. */
export type PlannerRoute = { id: string; name: string; from: string; to: string; minutes: number | null; note: string; price: string | null };

/** `titled`: the page shows the planner's title above it (design of December 2026), so the panel is headed "Flight details". */
export default function FlightPlanner({ locale, places, aircraft, initialJourney, cms, routes = [], titled = false }: { locale: Locale; places: PlannerPoint[]; aircraft: AircraftOption[]; initialJourney?: PlannerJourney; cms: PlannerText; routes?: PlannerRoute[]; titled?: boolean }) {
  const d = plannerCopy[locale], mn = locale === "mn";
  const text = (en: string, mongolian: string) => mn ? mongolian : en;
  const [from, setFrom] = useState(initialJourney?.from ?? places[0]);
  const [to, setTo] = useState<PlannerPoint | null>(initialJourney?.to ?? null);
  const [active, setActive] = useState<"from" | "to">("to");
  // One-way only: the brief removed the one-way / return choice (1.2); a return is arranged with the team in the request.
  const roundTrip = false;
  const [pax, setPax] = useState(initialJourney?.pax ?? String(Math.min(4, aircraft[0].seats)));
  const [waiting, setWaiting] = useState(initialJourney?.waiting ?? "2");
  const [date, setDate] = useState(initialJourney?.date ?? "");
  const [aircraftIndex, setAircraftIndex] = useState(Math.max(0, aircraft.findIndex(a => a.name === initialJourney?.aircraft)));
  const [picker, setPicker] = useState<"from" | "to" | null>(null);
  const [search, setSearch] = useState("");
  const [coordsOpen, setCoordsOpen] = useState(false);
  const [coords, setCoords] = useState({ lat: "", lng: "" });
  const [coordinateMessage, setCoordinateMessage] = useState("");
  const [restored, setRestored] = useState(false);
  const [shareStatus, setShareStatus] = useState("");
  const [shareFallback, setShareFallback] = useState("");
  const [copied, setCopied] = useState(false);
  // Why the request button cannot go on yet, shown under it after a click (the button never goes grey).
  const [reason, setReason] = useState("");
  const plannerRoot = useRef<HTMLElement>(null);
  const [notice, setNotice] = useState("");
  const [mobileView, setMobileView] = useState<"route" | "map">("route");
  const reviewDialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const selected = aircraft[aircraftIndex];
  const distance = to ? distanceKm(from, to) : 0;
  const total = distance * (roundTrip ? 2 : 1);
  const number = (v: number) => new Intl.NumberFormat(mn ? "mn-MN" : "en-US", { maximumFractionDigits: v < 100 ? 1 : 0 }).format(v);
  // Up to 16 people: one helicopter seats 8, a group of 9 to 16 flies in both.
  const passengersValid = Number.isInteger(Number(pax)) && Number(pax) >= 1 && Number(pax) <= MAX_PASSENGERS;
  const bothHelicopters = passengersValid && Number(pax) > SEATS_PER_HELICOPTER;
  const waitingValid = waiting !== "" && Number.isFinite(Number(waiting)) && Number(waiting) >= 0 && Number(waiting) <= 168;
  const today = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ulaanbaatar',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const dateValid = !date || (/^\d{4}-\d{2}-\d{2}$/.test(date) && date >= today);
  const valid = !!to && distance >= .1 && passengersValid && waitingValid && dateValid;
  const suggestions = places.filter(p => p.id !== from.id).slice(0, 4);
  // Named routes from the Routes screen come first; the plain place suggestions are the fallback when there are none.
  const routeCards = routes.flatMap(route => { const a = places.find(p => p.id === route.from), b = places.find(p => p.id === route.to); return a && b ? [{ ...route, a, b }] : []; }).slice(0, 4);
  function chooseRoute(card: { a: PlannerPoint; b: PlannerPoint }) {
    setFrom(card.a); setTo(card.b); setActive("to"); setCoords({ lat: String(card.b.lat), lng: String(card.b.lng) }); setCoordinateMessage(""); setNotice(""); setPicker(null); setShareStatus(""); setShareFallback("");
  }
  const matching = places.filter(p => p.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  useEffect(() => {
    const query = Object.fromEntries(new URLSearchParams(window.location.search));
    const saved = plannerEnquiry(query,locale,aircraft);
    if(saved) {
      const restorePoint = (name:string,lat:number,lng:number,target:string):PlannerPoint => places.find(p=>Math.abs(p.lat-lat)<.00001 && Math.abs(p.lng-lng)<.00001) ?? {id:`custom-${target}`,name,lat,lng};
      setFrom(restorePoint(saved.from,Number(query.fromLat),Number(query.fromLng),"from"));
      setTo(restorePoint(saved.to,Number(query.toLat),Number(query.toLng),"to"));
      setPax(saved.pax);setWaiting(saved.waiting);setDate(saved.date);
      setAircraftIndex(Math.max(0,aircraft.findIndex(a=>a.name===saved.aircraft)));
    } else {
      // No journey in the link: continue with what the visitor already chose in this tab (home search bar, an earlier request).
      const memory = readTrip();
      const known = (name: string | undefined, lat: number | undefined, lng: number | undefined, target: string): PlannerPoint | null => {
        if (!name) return null;
        const byName = places.find(p => p.name === name);
        if (byName) return byName;
        return lat !== undefined && lng !== undefined && validCoordinates(lat, lng) ? { id: `custom-${target}`, name, lat, lng } : null;
      };
      const rememberedFrom = known(memory.from, memory.fromLat, memory.fromLng, "from");
      const rememberedTo = known(memory.to, memory.toLat, memory.toLng, "to");
      if (rememberedFrom) setFrom(rememberedFrom);
      if (rememberedTo && (!rememberedFrom || distanceKm(rememberedFrom, rememberedTo) >= .1)) { setTo(rememberedTo); setCoords({ lat: String(rememberedTo.lat), lng: String(rememberedTo.lng) }); }
      if (memory.date) setDate(memory.date);
      if (memory.pax && Number(memory.pax) <= MAX_PASSENGERS) setPax(memory.pax);
    }
    setRestored(true);
  },[]); // Restore the URL when browser history remounts a cached page.
  useEffect(() => { if (picker) searchInput.current?.focus({ preventScroll: true }); }, [picker]);
  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") { setPicker(null); setCoordsOpen(false); } };
    const outside = (e: PointerEvent) => { if (!panel.current?.contains(e.target as Node)) setPicker(null); };
    document.addEventListener("keydown", close); document.addEventListener("pointerdown", outside);
    return () => { document.removeEventListener("keydown", close); document.removeEventListener("pointerdown", outside); };
  }, []);
  function choosePoint(point: PlannerPoint, target = active) {
    // The two ends must be different places: refuse the choice and say why, instead of showing 0 km.
    const other = target === "from" ? to : from;
    if (other && distanceKm(point, other) < .1) { setNotice(d.same); setPicker(null); return; }
    setNotice("");
    if (target === "from") setFrom(point); else setTo(point);
    setActive(target); setCoords({ lat: String(point.lat), lng: String(point.lng) }); setCoordinateMessage(""); setPicker(null); setShareStatus(""); setShareFallback("");
  }
  function pick(lat: number, lng: number, target = active) {
    if (!validCoordinates(lat, lng)) return;
    choosePoint({ id: `custom-${target}`, name: `${text("Map point", "Сонгосон цэг")} (${lat.toFixed(4)}, ${lng.toFixed(4)})`, lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) }, target);
  }
  function coordinateApply() {
    const lat = Number(coords.lat), lng = Number(coords.lng);
    if (!coords.lat.trim() || !coords.lng.trim() || !validCoordinates(lat, lng)) { setCoordinateMessage(d.invalid); return; }
    pick(lat, lng); setCoordinateMessage(d.saved);
  }
  function openPicker(target: "from" | "to") { setPicker(picker === target ? null : target); setActive(target); setSearch(""); }
  function setMapTarget(target: "from" | "to", reveal = true) {
    setActive(target); setPicker(null); const point = target === "from" ? from : to;
    setCoords({ lat: point ? String(point.lat) : "", lng: point ? String(point.lng) : "" }); setCoordinateMessage(""); if(reveal)setMobileView("map");
  }
  function reverse() {
    if (!to) return;
    setFrom(to); setTo(from); const point = active === "from" ? to : from;
    setCoords({ lat: String(point.lat), lng: String(point.lng) }); setShareStatus(""); setShareFallback("");
  }
  function reset() { setNotice(""); setFrom(places[0]); setTo(null); setActive("to"); setPax(String(Math.min(4, aircraft[0].seats))); setWaiting("2"); setDate(""); setAircraftIndex(0); setCoords({ lat: "", lng: "" }); setCoordinateMessage(""); setPicker(null); setCoordsOpen(false); setShareStatus(""); setShareFallback(""); }
  const query = new URLSearchParams({ service: "charter", planner: "1", from: from.name, to: to?.name ?? "", fromLat: String(from.lat), fromLng: String(from.lng), toLat: String(to?.lat ?? ""), toLng: String(to?.lng ?? ""), roundTrip: String(roundTrip), pax, waiting, date, aircraft: selected.name });
  const serializedQuery = query.toString();
  const hasDestination = Boolean(to);
  useEffect(() => {
    if(!restored)return;
    setShareStatus(""); setShareFallback("");
    // Keep the choice for the next request in this tab; a cleared destination is forgotten too.
    saveTrip({ from: from.name, fromLat: from.lat, fromLng: from.lng, to: to?.name, toLat: to?.lat, toLng: to?.lng, date: date || undefined, pax, roundTrip });
    if(valid)window.history.replaceState(null,"",`/${locale}/estimate?${serializedQuery}`);
    else if(window.location.search)window.history.replaceState(null,"",`/${locale}/estimate`); // never leave a stale journey in the link
  },[serializedQuery,valid,locale,hasDestination,restored]);
  async function share() {
    const url = `${window.location.origin}/${locale}/estimate?${query}`;
    if (await copyText(url)) { setShareStatus(text("Journey link copied", "Аяллын холбоосыг хууллаа")); setCopied(true); window.setTimeout(() => setCopied(false), COPIED_HOLD_MS); }
    else { setShareFallback(url); setShareStatus(text("Copy your journey link below", "Доорх аяллын холбоосыг хуулна уу")); }
  }
  const activePoint = active === "from" ? from : to;
  // Say what is actually wrong, not always "choose your destination".
  const routeAction = valid ? d.request
    : !to ? text("Choose your destination", "Очих газраа сонгоорой")
    : !passengersValid ? text("Check the passengers", "Зорчигчийн тоог шалгана уу")
    : !waitingValid ? text("Check the time on the ground", "Очих газарт байх хугацааг шалгана уу")
    : !dateValid ? text("Choose a valid date", "Огноогоо зөв сонгоно уу")
    : text("Choose two different places", "Хоёр өөр байршил сонгоно уу");
  useEffect(() => { setReason(""); }, [routeAction]);
  // A click on the incomplete request button: say why under it, then move focus to the first field to fix and shake it once.
  function explain() {
    const root = plannerRoot.current;
    if (!root) return;
    const tooMany = Number(pax) > MAX_PASSENGERS;
    setReason(!passengersValid && tooMany ? text(`Up to ${MAX_PASSENGERS} passengers: one helicopter seats ${SEATS_PER_HELICOPTER}, a larger group flies in both.`, `Дээд тал нь ${MAX_PASSENGERS} зорчигч: нэг нисдэг тэрэгт ${SEATS_PER_HELICOPTER}, том бүлэг хоёуланд нь нисдэг.`) : routeAction);
    let field: HTMLElement | null = null;
    if (!passengersValid) field = root.querySelector<HTMLElement>("#atlas-pax");
    else if (!waitingValid) { const more = root.querySelector<HTMLDetailsElement>(".atlas-more"); if (more) more.open = true; field = more?.querySelector<HTMLElement>("input") ?? null; }
    else if (!dateValid) field = root.querySelector<HTMLElement>(".atlas-date button");
    else field = root.querySelector<HTMLElement>(".atlas-route button");
    field?.focus();
    shake(field?.closest<HTMLElement>(".atlas-passengers, .atlas-more, .atlas-date, .atlas-route") ?? field);
  }
  return <section ref={plannerRoot} className={`atlas-page atlas-page--${mobileView}${to ? " atlas-page--has-route" : ""}`} aria-label={text("A-JET journey planner", "A-JET аялал төлөвлөгч")}>
    <div className="atlas-mobile-tabs" role="group" aria-label={text("Planner view", "Төлөвлөгчийн харагдац")}>
      <button type="button" aria-pressed={mobileView === "route"} onClick={() => setMobileView("route")}>{text("Your journey", "Таны аялал")}</button>
      <button type="button" aria-pressed={mobileView === "map"} onClick={() => setMobileView("map")}>{text("Explore the map", "Газрын зураг")}</button>
    </div>
    <div className="atlas-workspace">
      <aside className="atlas-panel" ref={panel} aria-label={d.details}>
        <div className="atlas-panel-scroll">
          <header className="atlas-heading"><div className="atlas-kicker"><button type="button" onClick={reset} aria-label={d.reset} title={d.reset}>↺</button></div>{titled ? <h2>{d.panelTitle}</h2> : <h1>{cms.plannerTitle}</h1>}</header>
          <div className="atlas-route">
            {(["from", "to"] as const).map(target => { const point = target === "from" ? from : to; return <div className={`atlas-route-stop${active === target ? " is-active" : ""}`} key={target}>
              <button className="atlas-stop-dot" type="button" aria-label={`${d.point} ${target === "from" ? "A" : "B"}`} aria-pressed={active === target} onClick={() => setMapTarget(target)}>{target === "from" ? "A" : "B"}</button>
              <button className="atlas-place-button" type="button" aria-expanded={picker === target} aria-controls={picker === target ? "atlas-place-search" : undefined} onClick={() => openPicker(target)}><span>{d[target]}</span><strong>{point ? (point.id.startsWith("custom-") ? text("A place of your own", "Таны сонгосон цэг") : point.name) : text("Where would you like to go?", "Хаашаа явах вэ?")}</strong><i aria-hidden="true">⌄</i></button>
            </div>; })}
            <button className="atlas-swap" type="button" disabled={!to} aria-label={d.swap} onClick={reverse}>⇅</button>
          </div>
          {picker && <div className="atlas-place-search" id="atlas-place-search"><div><input ref={searchInput} aria-label={text("Search destinations", "Байршил хайх")} placeholder={text("Find your destination…", "Байршил хайх…")} value={search} onChange={e => setSearch(e.target.value)} /><button type="button" aria-label={text("Close places", "Байршлын жагсаалт хаах")} onClick={() => setPicker(null)}>×</button></div><ul>{matching.map(p => <li key={p.id}><button type="button" onClick={() => choosePoint(p, picker)}><span><b>{p.name}</b><small>{p.lat.toFixed(3)}° · {p.lng.toFixed(3)}°</small></span></button></li>)}</ul>{matching.length === 0 && <p>{text("No matches. Choose a point on the map instead.", "Байршил олдсонгүй. Газрын зураг дээр цэг сонгоорой.")}</p>}<button className="atlas-pick-map" type="button" onClick={() => setMapTarget(picker)}>⌖ {text("Choose directly on the map", "Газрын зураг дээрээс сонгох")}</button></div>}
          <div className="atlas-compact-fields">
            <div className="atlas-date"><DateField label={text("Travel date", "Нисэх өдөр")} value={date} onChange={setDate} locale={locale} passengers={passengersValid ? Number(pax) : 1} /></div>
            <div className="atlas-passengers"><label htmlFor="atlas-pax">{d.passengers}</label><div><button type="button" aria-label={text("Fewer passengers", "Зорчигч хасах")} disabled={Number(pax) <= 1} onClick={() => setPax(String(Math.max(1, (Number(pax) || 1) - 1)))}>−</button><input id="atlas-pax" type="number" min="1" max={MAX_PASSENGERS} step="1" value={pax} aria-invalid={!passengersValid} onChange={e => setPax(e.target.value)} /><button type="button" aria-label={text("More passengers", "Зорчигч нэмэх")} disabled={Number(pax) >= MAX_PASSENGERS} onClick={() => setPax(String(Math.min(MAX_PASSENGERS, (Number(pax) || 0) + 1)))}>+</button></div></div>
          </div>
          {!dateValid && <p className="atlas-error" role="status">{text("Choose today or a future date.", "Өнөөдөр эсвэл дараагийн өдрийг сонгоно уу.")}</p>}
          {!passengersValid && <p className="atlas-error" role="status">{text(`Choose 1–${MAX_PASSENGERS} passengers.`, `Зорчигчийн тоог 1–${MAX_PASSENGERS} хооронд оруулна уу.`)}</p>}
          {bothHelicopters && <p className="atlas-route-guidance" role="status">{text("More than 8 people: your group flies in both of our helicopters (8 seats each).", "8-аас олон хүн: та манай хоёр нисдэг тэргээр хоёуланг нь ашиглан нисэнэ (тус бүр 8 суудалтай).")}</p>}
          <details className="atlas-more"><summary>{text("Time on the ground", "Очих газарт байх хугацаа")}<span>{waiting || "0"} {d.hours} ＋</span></summary><label>{d.waiting}<input type="number" min="0" max="168" step="any" value={waiting} aria-invalid={!waitingValid} onChange={e => setWaiting(e.target.value)} /></label><p>{d.waitingNote}</p>{!waitingValid && <p className="atlas-error">{text("Enter 0–168 hours.", "0–168 цагийн хооронд оруулна уу.")}</p>}</details>
          {aircraft.length > 1 && !bothHelicopters && <div className="atlas-aircraft"><img src={selected.image || "/img/ajet/ec145-rooftop.webp"} alt="" /><div><span>{text("YOUR AIRCRAFT PREFERENCE", "НИСДЭГ ТЭРЭГНИЙ СОНГОЛТ")}</span>{aircraft.length > 1 ? <select aria-label={d.aircraft} value={aircraftIndex} onChange={e => { const index = Number(e.target.value); setAircraftIndex(index); }}>{aircraft.map((a,i) => <option key={a.name} value={i}>{a.name}</option>)}</select> : <b>{selected.name}</b>}<small>{text(`Up to ${selected.seats} guests`, `${selected.seats} хүртэл зорчигч`)} · {text("Private charter", "Хувийн нислэг")}</small></div><span className="atlas-aircraft-check" aria-hidden="true">✓</span></div>}
          <details className="atlas-coordinates" open={coordsOpen} onToggle={e => setCoordsOpen(e.currentTarget.open)}><summary>{d.coordinateTitle}<span>{active === "from" ? "A" : "B"} ＋</span></summary><div className="atlas-coordinate-target"><button type="button" aria-pressed={active === "from"} onClick={() => setMapTarget("from",false)}>A · {d.from}</button><button type="button" aria-pressed={active === "to"} onClick={() => setMapTarget("to",false)}>B · {d.to}</button></div><div className="atlas-coordinate-fields"><label>{d.lat}<input inputMode="decimal" placeholder={String(activePoint?.lat ?? 47.92)} value={coords.lat} onChange={e => setCoords({ ...coords, lat: e.target.value })} /></label><label>{d.lng}<input inputMode="decimal" placeholder={String(activePoint?.lng ?? 106.92)} value={coords.lng} onChange={e => setCoords({ ...coords, lng: e.target.value })} /></label></div><button type="button" className="atlas-coordinate-apply" onClick={coordinateApply}>{d.apply}</button><p role="status">{coordinateMessage}</p></details>
        </div>
        <div className="atlas-panel-footer">
          <div className="atlas-distance" aria-live="polite"><div><span>{d.total}</span><strong>{to ? number(total) : "—"}<small>{d.km}</small></strong></div></div>
          {valid ? <button type="button" className="atlas-continue" onClick={()=>reviewDialog.current?.showModal()}>{text("Review your journey", "Аяллаа хянах")}</button> : <button className="atlas-continue" type="button" onClick={() => { if (!to) { openPicker("to"); setMobileView("route"); } else explain(); }}>{routeAction}</button>}
          {reason && !valid && <p className="atlas-error">{reason}</p>}
          <span className="sr-only" aria-live="polite">{reason && !valid ? reason : ""}</span>
          {(notice || (to && distance < .1)) && <p className="atlas-error" role="status">{notice || d.same}</p>}
          <p className="atlas-route-guidance">{text("Map selections are reference points, not approved landing sites. Flight time and landing arrangements are confirmed by our team.", "Сонгосон цэгүүд нь баталгаажсан буух талбай биш. Нислэгийн хугацаа, буух боломжийг манай баг шалгана.")}</p>
        </div>
      </aside>
      <div className="atlas-map-panel">
        <PlannerMap from={from} to={to} active={active} onPick={pick} onMove={(target,lat,lng) => pick(lat,lng,target)} places={places} onPlace={point => choosePoint(point,"to")} locale={locale} label={d.mapLabel} loading={d.loading} errorText={d.mapError} />
        {to && <div className="atlas-map-heading"><h2>{to.id.startsWith("custom-") ? text("Your own corner of Mongolia.", "Таны сонгосон аялал.") : to.name}</h2><span>{`${from.id.startsWith("custom-") ? text("Your departure", "Эхлэх цэг") : from.name} ${roundTrip ? "⇄" : "→"} ${to.id.startsWith("custom-") ? text("Your destination", "Очих цэг") : to.name}`}</span></div>}
        <div className="atlas-map-actions"><button type="button" onClick={share} disabled={!valid} aria-label={text("Copy journey link", "Аяллын холбоос хуулах")}>{copied ? <span className="ajet-copied"><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>{uiText[locale].copied}</span> : text("Share journey", "Аяллаа хуваалцах")}</button><span role="status">{shareStatus}</span>{shareFallback && <input aria-label={text("Journey link", "Аяллын холбоос")} readOnly value={shareFallback} onFocus={e => e.target.select()} />}</div>
        <div className="atlas-discover"><div className="atlas-discover-heading"><p>{text("A LITTLE INSPIRATION", "АЯЛЛЫН САНАА")}</p></div><div className="atlas-destination-cards">{routeCards.map((card,i) => <button type="button" key={card.id} className={`atlas-destination atlas-destination--route${from.id === card.a.id && to?.id === card.b.id ? " is-selected" : ""}`} onClick={() => chooseRoute(card)} aria-pressed={from.id === card.a.id && to?.id === card.b.id}><div className="atlas-destination-art" aria-hidden="true"><svg viewBox="0 0 160 90"><path d="M-10 80 35 32 66 57 103 5 170 76M-5 100 35 52 66 78 103 25 170 96M-10 60 35 12 66 37 103 -15 170 56"/><circle cx="120" cy="22" r="8"/></svg><span>0{i+1}</span></div><div><span><b>{card.name}</b><small>{number(distanceKm(card.a,card.b))} {d.km}{card.minutes ? ` · ${card.minutes} ${text("min","мин")}` : ""}{card.price ? ` · ${card.price}` : ""}</small></span><i aria-hidden="true"></i></div></button>)}{routeCards.length === 0 && suggestions.map((p,i) => <button type="button" key={p.id} className={`atlas-destination atlas-destination--${p.id}${to?.id === p.id ? " is-selected" : ""}`} onClick={() => choosePoint(p,"to")} aria-pressed={to?.id === p.id}><div className="atlas-destination-art" aria-hidden="true"><svg viewBox="0 0 160 90"><path d="M-10 80 35 32 66 57 103 5 170 76M-5 100 35 52 66 78 103 25 170 96M-10 60 35 12 66 37 103 -15 170 56"/><circle cx="120" cy="22" r="8"/></svg><span>0{i+1}</span></div><div><span><b>{p.name}</b><small>{number(distanceKm(from,p))} {d.km}</small></span><i aria-hidden="true"></i></div></button>)}</div></div>
        <div className="atlas-map-mobile-brief"><div><span>{to ? text("TOTAL DIRECT DISTANCE", "НИЙТ ШУЛУУН ЗАЙ") : text("YOUR NEXT JOURNEY", "ТАНЫ ДАРААГИЙН АЯЛАЛ")}</span><b>{to ? `${number(total)} ${d.km}` : text("Choose a destination", "Очих газраа сонгох")}</b></div><button type="button" onClick={() => { setMobileView("route"); if(!to)openPicker("to"); }}>{text("Trip details", "Аяллын мэдээлэл")}</button></div>
      </div>
    </div>
    <dialog ref={reviewDialog} className="signature-dialog" aria-labelledby="journey-review-title"><button type="button" className="dialog-close" onClick={()=>reviewDialog.current?.close()}>{text("Back to planning", "Төлөвлөлт рүү буцах")} ×</button><p className="eyebrow">A-JET / 03</p><h2 id="journey-review-title">{text("Your journey, at a glance.", "Таны аяллын тойм.")}</h2><dl><div><dt>{d.from}</dt><dd>{from.name}</dd></div><div><dt>{d.to}</dt><dd>{to?.name}</dd></div><div><dt>{text("Journey", "Аялал")}</dt><dd>{roundTrip?d.return:d.oneWay}</dd></div><div><dt>{text("Travel date", "Нисэх өдөр")}</dt><dd>{date ? formatDate(date, locale) : text("To be discussed", "Тохиролцоно")}</dd></div><div><dt>{d.passengers}</dt><dd>{pax}</dd></div><div><dt>{d.waiting}</dt><dd>{waiting} {d.hours}</dd></div><div><dt>{d.aircraft}</dt><dd>{selected.name}</dd></div><div><dt>{text("Total direct distance", "Нийт шулуун зай")}</dt><dd>{number(total)} {d.km}</dd></div></dl><p className="review-note">{text("This is a planning outline, not a flight reservation. Your operations team will confirm the flown route, landing permissions, aircraft, luggage allowance and written proposal. You can add catering, photography and transfers in the next step.", "Энэ нь нислэгийн захиалга бус, аяллын төлөвлөгөө юм. Манай баг нисэх маршрут, буух зөвшөөрөл, нисдэг тэрэг, ачааны боломжийг шалгаж бичгээр санал өгнө. Дараагийн алхамд кейтеринг, зураг авалт, газрын тээврээ нэмэх боломжтой.")}</p><Link className="btn" href={`/${locale}/quote?${query}`}>{text("Continue to private enquiry", "Хүсэлтээ үргэлжлүүлэх")}</Link></dialog>
  </section>;
}
