"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import PlannerMap from "@/components/PlannerMap";
import { PanelHead, Sheet } from "@/components/booking/FieldPanel";
import OptionPicker from "@/components/booking/OptionPicker";
import TripDates from "@/components/booking/TripDates";
import { PassengerWheel, TimeWheel } from "@/components/booking/WheelFields";
import { distanceKm, plannerCopy, plannerEnquiry, validCoordinates, type PlannerPoint } from "@/lib/planner";
import type { SiteText } from "@/lib/cms-fields";
import { formatDay } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { readTrip, saveTrip } from "@/lib/trip-memory";
import { DEPARTURE_TIMES, isDepartureTime, MAX_PASSENGERS, SEATS_PER_HELICOPTER } from "@/lib/flight-locations";
import { COPIED_HOLD_MS, copyText, shake } from "@/lib/motion";
import { useSwipeClose } from "@/lib/swipe-close";
import { onlyWhenTapped, touchFirst } from "@/lib/touch";
import { uiText } from "@/lib/ui-text";
import { charterFormText } from "@/lib/text/charter-form";
import { plannerUiText } from "@/lib/text/planner-ui";
import { quickBookText } from "@/lib/text/quick-book";
import { tripTimeText } from "@/lib/text/trip-time";

type AircraftOption = { name: string; seats: number; image?: string };
export type PlannerJourney = { from: PlannerPoint; to: PlannerPoint; roundTrip: boolean; pax: string; waiting: string; date: string; time: string; aircraft: string };

export type PlannerText = Pick<SiteText, "plannerTitle">;
/** A named route from the Routes screen, shown as a suggestion; `from` and `to` are planner place ids. */
export type PlannerRoute = { id: string; name: string; from: string; to: string; minutes: number | null; note: string; price: string | null };

/** `titled`: the page shows the planner's title above it (design of December 2026), so the panel is headed "Flight details". */
export default function FlightPlanner({ locale, places, aircraft, initialJourney, cms, routes = [], titled = false }: { locale: Locale; places: PlannerPoint[]; aircraft: AircraftOption[]; initialJourney?: PlannerJourney; cms: PlannerText; routes?: PlannerRoute[]; titled?: boolean }) {
  const d = plannerCopy[locale], mn = locale === "mn";
  const pt = plannerUiText[mn ? "mn" : "en"];
  const [from, setFrom] = useState(initialJourney?.from ?? places[0]);
  const [to, setTo] = useState<PlannerPoint | null>(initialJourney?.to ?? null);
  const [active, setActive] = useState<"from" | "to">("to");
  // One-way only: the brief removed the one-way / return choice (1.2); a return is arranged with the team in the request.
  const roundTrip = false;
  const [pax, setPax] = useState(initialJourney?.pax ?? String(Math.min(4, aircraft[0].seats)));
  const [waiting, setWaiting] = useState(String(Math.round(Number(initialJourney?.waiting ?? 2))));
  const [date, setDate] = useState(initialJourney?.date ?? "");
  const [time, setTime] = useState(initialJourney?.time ?? "");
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
  useSwipeClose(reviewDialog);
  const route = useRef<HTMLDivElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const selected = aircraft[aircraftIndex];
  const distance = to ? distanceKm(from, to) : 0;
  const total = distance * (roundTrip ? 2 : 1);
  const number = (v: number) => new Intl.NumberFormat(mn ? "mn-MN" : "en-US", { maximumFractionDigits: v < 100 ? 1 : 0 }).format(v);
  // Up to 16 people: one helicopter seats 8, a group of 9 to 16 flies in both.
  const bothHelicopters = Number(pax) > SEATS_PER_HELICOPTER;
  const today = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ulaanbaatar',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const dateValid = !date || (/^\d{4}-\d{2}-\d{2}$/.test(date) && date >= today);
  const valid = !!to && distance >= .1 && dateValid;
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
      setPax(saved.pax);setWaiting(String(Math.round(Number(saved.waiting))));setDate(saved.date);setTime(saved.time);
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
      if (memory.time && isDepartureTime(memory.time)) setTime(memory.time);
      if (memory.pax && Number(memory.pax) >= 1 && Number(memory.pax) <= MAX_PASSENGERS) setPax(memory.pax);
    }
    setRestored(true);
  },[]); // Restore the URL when browser history remounts a cached page.
  useEffect(() => { if (picker && !touchFirst()) searchInput.current?.focus({ preventScroll: true }); }, [picker]);
  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") { setPicker(null); setCoordsOpen(false); } };
    const outside = (e: PointerEvent) => { if (!route.current?.contains(e.target as Node)) setPicker(null); };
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
    choosePoint({ id: `custom-${target}`, name: `${pt.planner.mapPoint} (${lat.toFixed(4)}, ${lng.toFixed(4)})`, lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) }, target);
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
  function reset() { setNotice(""); setFrom(places[0]); setTo(null); setActive("to"); setPax(String(Math.min(4, aircraft[0].seats))); setWaiting("2"); setDate(""); setTime(""); setAircraftIndex(0); setCoords({ lat: "", lng: "" }); setCoordinateMessage(""); setPicker(null); setCoordsOpen(false); setShareStatus(""); setShareFallback(""); }
  const query = new URLSearchParams({ service: "charter", planner: "1", from: from.name, to: to?.name ?? "", fromLat: String(from.lat), fromLng: String(from.lng), toLat: String(to?.lat ?? ""), toLng: String(to?.lng ?? ""), roundTrip: String(roundTrip), pax, waiting, date, time, aircraft: selected.name });
  const serializedQuery = query.toString();
  const hasDestination = Boolean(to);
  useEffect(() => {
    if(!restored)return;
    setShareStatus(""); setShareFallback("");
    // Keep the choice for the next request in this tab; a cleared destination is forgotten too.
    saveTrip({ from: from.name, fromLat: from.lat, fromLng: from.lng, to: to?.name, toLat: to?.lat, toLng: to?.lng, date: date || undefined, time: time || undefined, pax, roundTrip });
    if(valid)window.history.replaceState(null,"",`/${locale}/estimate?${serializedQuery}`);
    else if(window.location.search)window.history.replaceState(null,"",`/${locale}/estimate`); // never leave a stale journey in the link
  },[serializedQuery,valid,locale,hasDestination,restored]);
  async function share() {
    const url = `${window.location.origin}/${locale}/estimate?${query}`;
    if (await copyText(url)) { setShareStatus(pt.planner.journeyLinkCopied); setCopied(true); window.setTimeout(() => setCopied(false), COPIED_HOLD_MS); }
    else { setShareFallback(url); setShareStatus(pt.planner.copyYourJourneyLink); }
  }
  const activePoint = active === "from" ? from : to;
  // Say what is actually wrong, not always "choose your destination".
  const routeAction = valid ? d.request
    : !to ? pt.planner.chooseYourDestination
    : !dateValid ? pt.planner.chooseAValidDate
    : pt.planner.chooseTwoDifferentPlaces;
  useEffect(() => { setReason(""); }, [routeAction]);
  // A click on the incomplete request button: say why under it, then move focus to the first field to fix and shake it once.
  function explain() {
    const root = plannerRoot.current;
    if (!root) return;
    setReason(routeAction);
    const field = root.querySelector<HTMLElement>(dateValid ? ".atlas-route button" : ".atlas-date button");
    field?.focus();
    shake(field?.closest<HTMLElement>(".atlas-date, .atlas-route") ?? field);
  }
  const placeField = (target: "from" | "to") => {
    const point = target === "from" ? from : to;
    return (
      <div className="sr-field">
        <div className="lp">
          <button className="lp-trigger" type="button" aria-haspopup="dialog" aria-expanded={picker === target} onClick={() => openPicker(target)}>
            <span className="lp-trigger__label">{d[target]}</span>
            <span className={`lp-trigger__value${point ? "" : " is-empty"}`}>{point ? (point.id.startsWith("custom-") ? pt.planner.aPlaceOfYour : point.name) : pt.planner.whereWouldYouLike}</span>
          </button>
          {picker === target && (
            <Sheet className="lp-pop" label={d[target]} onClose={() => setPicker(null)}>
              <PanelHead title={d[target]} close={pt.planner.closePlaces} onClose={() => setPicker(null)} />
              <div className="hb-search">
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M20 20l-3.5-3.5M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z" /></svg>
                <input ref={searchInput} {...onlyWhenTapped} type="search" autoComplete="off" aria-label={pt.planner.searchDestinations} placeholder={pt.planner.findYourDestination} value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              {matching.length === 0 && <p className="hb-empty">{pt.planner.noMatchesChooseA}</p>}
              <ul className="lp-list">
                <li><button type="button" className="lp-opt" onClick={() => setMapTarget(target)}><span className="lp-opt__main">⌖ {pt.planner.chooseDirectlyOnThe}</span></button></li>
                {matching.map((p) => <li key={p.id}><button type="button" className={`lp-opt${point?.id === p.id ? " is-current" : ""}`} aria-pressed={point?.id === p.id} onClick={() => choosePoint(p, target)}><span className="lp-opt__main">{p.name}</span></button></li>)}
              </ul>
            </Sheet>
          )}
        </div>
      </div>
    );
  };
  return <section ref={plannerRoot} className={`atlas-page atlas-page--${mobileView}${to ? " atlas-page--has-route" : ""}`} aria-label={pt.planner.aJetJourneyPlanner}>
    <div className="atlas-mobile-tabs" role="group" aria-label={pt.planner.plannerView}>
      <button type="button" aria-pressed={mobileView === "route"} onClick={() => setMobileView("route")}>{pt.planner.yourJourney}</button>
      <button type="button" aria-pressed={mobileView === "map"} onClick={() => setMobileView("map")}>{pt.planner.exploreTheMap}</button>
    </div>
    <div className="atlas-workspace">
      <aside className="atlas-panel" aria-label={d.details}>
        <div className="atlas-panel-scroll nf">
          <header className="atlas-heading"><div className="atlas-kicker"><button type="button" onClick={reset} aria-label={d.reset} title={d.reset}>↺</button></div>{titled ? <h2>{d.panelTitle}</h2> : <h1>{cms.plannerTitle}</h1>}</header>
          <div className="sr-trip atlas-route" ref={route}>
            {placeField("from")}
            <button type="button" className="sr-swap" disabled={!to} aria-label={d.swap} title={d.swap} onClick={reverse}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h15l-4-4M20 16H5l4 4" /></svg>
            </button>
            {placeField("to")}
          </div>
          <div className="sr-grid atlas-when">
            <div className="atlas-date"><TripDates locale={locale} label={pt.planner.travelDate} roundTrip={false} departure={date} returnDate="" passengers={Number(pax)} invalid={!dateValid} closeLabel={tripTimeText[locale].close} onChange={setDate} /></div>
            <TimeWheel locale={locale} label={charterFormText[locale].time} flexible={quickBookText[locale].flexible} times={DEPARTURE_TIMES} value={time} onChange={setTime} />
          </div>
          {!dateValid && <p className="bk-error" role="status">{pt.planner.chooseTodayOrA}</p>}
          <div className="sr-grid atlas-when">
            <PassengerWheel label={d.passengers} title={d.passengers} note={quickBookText[locale].paxMax.replace("{max}", String(MAX_PASSENGERS))} confirm={tripTimeText[locale].done} close={tripTimeText[locale].close} max={MAX_PASSENGERS} value={Number(pax)} onChange={(next) => setPax(String(next))} />
            <PassengerWheel label={pt.planner.timeOnTheGroundShort} title={pt.planner.timeOnTheGround} note={d.waitingNote} unit={d.hours} confirm={tripTimeText[locale].done} close={tripTimeText[locale].close} min={0} max={168} value={Number(waiting)} onChange={(next) => setWaiting(String(next))} />
          </div>
          {bothHelicopters && <p className="cf-notice" role="status">{pt.planner.moreThan8People}</p>}
          {aircraft.length > 1 && !bothHelicopters && <OptionPicker label={d.aircraft} title={d.aircraft} value={selected.name} closeLabel={tripTimeText[locale].close} onChange={(name) => setAircraftIndex(Math.max(0, aircraft.findIndex((a) => a.name === name)))} options={aircraft.map((a) => ({ value: a.name, label: a.name, hint: pt.planner.upToGuests.replace("{seats}", String(a.seats)) }))} />}
          <details className="rq-more" open={coordsOpen} onToggle={e => setCoordsOpen(e.currentTarget.open)}>
            <summary>{d.coordinateTitle}</summary>
            <div className="rq-more__body">
              <div className="sr-pills">{(["from", "to"] as const).map((target) => <button key={target} type="button" aria-pressed={active === target} onClick={() => setMapTarget(target, false)}>{d[target]}</button>)}</div>
              <div className="bk-fields atlas-coordinates">
                <label>{d.lat}<input inputMode="decimal" placeholder={String(activePoint?.lat ?? 47.92)} value={coords.lat} onChange={e => setCoords({ ...coords, lat: e.target.value })} /></label>
                <label>{d.lng}<input inputMode="decimal" placeholder={String(activePoint?.lng ?? 106.92)} value={coords.lng} onChange={e => setCoords({ ...coords, lng: e.target.value })} /></label>
              </div>
              <button type="button" className="cf-add" onClick={coordinateApply}>{d.apply}</button>
              <p className="bk-error" role="status">{coordinateMessage}</p>
            </div>
          </details>
        </div>
        <div className="atlas-panel-footer nf">
          <p className="atlas-distance" aria-live="polite"><span>{d.total}</span><strong>{to ? `${number(total)} ${d.km}` : "—"}</strong></p>
          {valid ? <button type="button" className="rq-send" onClick={()=>reviewDialog.current?.showModal()}>{pt.planner.reviewYourJourney}</button> : <button className="rq-send" type="button" onClick={() => { if (!to) { openPicker("to"); setMobileView("route"); } else explain(); }}>{routeAction}</button>}
          {reason && !valid && <p className="bk-error">{reason}</p>}
          <span className="sr-only" aria-live="polite">{reason && !valid ? reason : ""}</span>
          {(notice || (to && distance < .1)) && <p className="bk-error" role="status">{notice || d.same}</p>}
          <p className="bk-muted">{pt.planner.mapSelectionsAreReference}</p>
        </div>
      </aside>
      <div className="atlas-map-panel">
        <PlannerMap from={from} to={to} active={active} onPick={pick} onMove={(target,lat,lng) => pick(lat,lng,target)} places={places} onPlace={point => choosePoint(point,"to")} locale={locale} label={d.mapLabel} loading={d.loading} errorText={d.mapError} />
        {to && <div className="atlas-map-heading"><h2>{to.id.startsWith("custom-") ? pt.planner.yourOwnCornerOf : to.name}</h2><span>{`${from.id.startsWith("custom-") ? pt.planner.yourDeparture : from.name} ${roundTrip ? "⇄" : "→"} ${to.id.startsWith("custom-") ? pt.planner.yourDestination : to.name}`}</span></div>}
        <div className="atlas-map-actions"><button type="button" onClick={share} disabled={!valid} aria-label={pt.planner.copyJourneyLink}>{copied ? <span className="ajet-copied"><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>{uiText[locale].copied}</span> : pt.planner.shareJourney}</button><span role="status">{shareStatus}</span>{shareFallback && <input aria-label={pt.planner.journeyLink} readOnly value={shareFallback} onFocus={e => e.target.select()} />}</div>
        <div className="atlas-discover"><div className="atlas-discover-heading"><p>{pt.planner.aLittleInspiration}</p></div><div className="atlas-destination-cards">{routeCards.map((card,i) => <button type="button" key={card.id} className={`atlas-destination atlas-destination--route${from.id === card.a.id && to?.id === card.b.id ? " is-selected" : ""}`} onClick={() => chooseRoute(card)} aria-pressed={from.id === card.a.id && to?.id === card.b.id}><div className="atlas-destination-art" aria-hidden="true"><svg viewBox="0 0 160 90"><path d="M-10 80 35 32 66 57 103 5 170 76M-5 100 35 52 66 78 103 25 170 96M-10 60 35 12 66 37 103 -15 170 56"/><circle cx="120" cy="22" r="8"/></svg><span>0{i+1}</span></div><div><span><b>{card.name}</b><small>{number(distanceKm(card.a,card.b))} {d.km}{card.minutes ? ` · ${card.minutes} ${pt.planner.min}` : ""}{card.price ? ` · ${card.price}` : ""}</small></span><i aria-hidden="true"></i></div></button>)}{routeCards.length === 0 && suggestions.map((p,i) => <button type="button" key={p.id} className={`atlas-destination atlas-destination--${p.id}${to?.id === p.id ? " is-selected" : ""}`} onClick={() => choosePoint(p,"to")} aria-pressed={to?.id === p.id}><div className="atlas-destination-art" aria-hidden="true"><svg viewBox="0 0 160 90"><path d="M-10 80 35 32 66 57 103 5 170 76M-5 100 35 52 66 78 103 25 170 96M-10 60 35 12 66 37 103 -15 170 56"/><circle cx="120" cy="22" r="8"/></svg><span>0{i+1}</span></div><div><span><b>{p.name}</b><small>{number(distanceKm(from,p))} {d.km}</small></span><i aria-hidden="true"></i></div></button>)}</div></div>
        <div className="atlas-map-mobile-brief"><div><span>{to ? pt.planner.totalDirectDistance : pt.planner.yourNextJourney}</span><b>{to ? `${number(total)} ${d.km}` : pt.planner.chooseADestination}</b></div><button type="button" onClick={() => { setMobileView("route"); if(!to)openPicker("to"); }}>{pt.planner.tripDetails}</button></div>
      </div>
    </div>
    <dialog ref={reviewDialog} className="booking-dialog nf-dialog" aria-labelledby="journey-review-title">
      <div className="booking-dialog__inner nf">
        <div className="booking-dialog__head">
          <h2 id="journey-review-title">{pt.planner.yourJourneyAtA}</h2>
          <button type="button" className="booking-dialog__close" aria-label={pt.planner.backToPlanning} onClick={() => reviewDialog.current?.close()}>×</button>
        </div>
        <dl className="nf-list">
          {[[d.from, from.name], [d.to, to?.name], [pt.planner.journey, roundTrip ? d.return : d.oneWay], [pt.planner.travelDate, date ? formatDay(date, locale) : pt.planner.toBeDiscussed], [charterFormText[locale].time, time || pt.planner.toBeDiscussed], [d.passengers, pax],
            [pt.planner.timeOnTheGround, `${waiting} ${d.hours}`], [d.aircraft, selected.name], [pt.planner.totalDirectDistance2, `${number(total)} ${d.km}`]].map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
        </dl>
        <div className="bk-send">
          <Link className="rq-send" href={`/${locale}/quote?${query}`}>{pt.planner.continueToPrivateEnquiry}</Link>
          <p className="bk-muted">{pt.planner.thisIsAPlanning}</p>
        </div>
      </div>
    </dialog>
  </section>;
}
