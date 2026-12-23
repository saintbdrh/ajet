"use client";

import { Fragment, useCallback, useEffect, useState, type FormEvent } from "react";
import type { TextLocale } from "@/lib/i18n";
import type { AdminPlace, AdminRoute } from "@/lib/routes";
import { apiRequest as call } from "@/lib/api-client";
import ImagePicker from "@/components/ImagePicker";
import { adminText } from "@/lib/admin-dictionary";
import { moveItem } from "@/lib/layout-order";

// Маршрут (Routes): the places the planner and the airport express offer, named routes (optionally linked to an internal
// price), and the tours' stops and package price. Content editors and owners.

const words = {
  mn: {
    title: "Маршрут", intro: "Төлөвлөгч болон нисэх буудлын шуурхай нислэгт санал болгох газрууд, нэрлэсэн маршрутууд, аяллын цэгүүд ба багцын үнийг энд засна. Өөрчлөлт сайт дээр шууд гарна.",
    tabs: { places: "Газрууд", routes: "Маршрутууд", tours: "Аялал" },
    save: "Хадгалах", saving: "Хадгалж байна…", cancel: "Болих", saved: "Хадгаллаа.", edit: "Засах", remove: "Устгах", confirmRemove: "Үүнийг устгах уу?", loading: "Ачаалж байна…", none: "алга",
    published: "Сайт дээр харагдана", hidden: "Нуусан", order: "Дараалал", nameMn: "Нэр (монгол)", nameEn: "Нэр (англи)",
    newPlace: "Газар нэмэх", kind: "Төрөл", planner: "Төлөвлөгчийн газар (координаттай)", landing_site: "Хот дахь буух талбай (нисэх буудлын шуурхай нислэг)", lat: "Өргөрөг", lng: "Уртраг",
    placeHelp: "Төлөвлөгчийн газар зайг тооцохын тулд координат шаардана. Буух талбайд координат шаардлагагүй. Баталгаажаагүй координат бүү оруулаарай.",
    newRoute: "Маршрут нэмэх", from: "Хаанаас", to: "Хаашаа", minutes: "Нислэгийн хугацаа (минут, заавал биш)", noteMn: "Тайлбар (монгол)", noteEn: "Тайлбар (англи)", pricingItem: "Үнэ (Үнэ хэсгээс)", noPrice: "Үнэгүй", showPrice: "Энэ үнийг зочдод харуулах",
    routeHelp: "Нийтлэгдсэн маршрутууд төлөвлөгчийн «Аяллын санаа» хэсэгт гарч, дарахад хоёр цэгийг бөглөнө. Үнийг зөвхөн «харуулах» сонгосон, мөн Үнэ хэсэгт нийтлэгдсэн үед л харуулна.",
    tourPrice: "Багцын нийт үнэ (заавал биш)", currency: "Валют", party: "Хэдэн хүнд", noticeMn: "Анхааруулга (монгол)", noticeEn: "Анхааруулга (англи)", stops: "Аяллын цэгүүд", position: "№", variant: "Хувилбар", variantHelp: "Хоосон бол бүх хувилбарт орно. Жишээ нь «tuul», «city».",
    addStop: "Цэг нэмэх", tourHelp: "Эхний 5 цэг схем зураг дээр харагдана. Аяллын нэр, анхааруулга «Бичвэр» хэсэгт засагдана.", total: "нийт", person: "хүн",
  },
  en: {
    title: "Routes", intro: "Edit the places the planner and the airport express offer, named routes, and the tours' stops and package price here. Changes show on the website at once.",
    tabs: { places: "Places", routes: "Routes", tours: "Tours" },
    save: "Save", saving: "Saving…", cancel: "Cancel", saved: "Saved.", edit: "Edit", remove: "Delete", confirmRemove: "Delete this?", loading: "Loading…", none: "none",
    published: "Shown on the site", hidden: "Hidden", order: "Order", nameMn: "Name (Mongolian)", nameEn: "Name (English)",
    newPlace: "Add a place", kind: "Type", planner: "Planner place (with coordinates)", landing_site: "City landing site (airport express)", lat: "Latitude", lng: "Longitude",
    placeHelp: "A planner place needs coordinates so distances can be measured. A landing site does not. Do not enter coordinates that have not been verified.",
    newRoute: "Add a route", from: "From", to: "To", minutes: "Flight time (minutes, optional)", noteMn: "Note (Mongolian)", noteEn: "Note (English)", pricingItem: "Price (from the Prices screen)", noPrice: "No price", showPrice: "Show this price to visitors",
    routeHelp: "Published routes appear in the planner's inspiration cards; tapping one fills both ends. A price is shown only when “show” is ticked and the price is published on the Prices screen.",
    tourPrice: "Package price in total (optional)", currency: "Currency", party: "For how many people", noticeMn: "Notice (Mongolian)", noticeEn: "Notice (English)", stops: "Tour stops", position: "No.", variant: "Version", variantHelp: "Leave empty for stops in every version. Example: “tuul”, “city”.",
    addStop: "Add a stop", tourHelp: "The first 5 stops are drawn on the sketch. The tour's title and notice are edited on the Text screen.", total: "total", person: "people",
  },
};

type Price = { id: string; labelMn: string; labelEn: string; amountMinor: number; currency: string };
type View = "places" | "routes" | "tours";
type PlaceDraft = { id?: string; kind: "planner" | "landing_site"; nameMn: string; nameEn: string; latitude: string; longitude: string; isPublished: boolean; orderIndex: string; imageKey: string | null; focalX: number; focalY: number };
const blankPlace: PlaceDraft = { kind: "planner", nameMn: "", nameEn: "", latitude: "", longitude: "", isPublished: true, orderIndex: "100", imageKey: null, focalX: 50, focalY: 50 };
type StopDraft = { position: string; variant: string; mn: string; en: string };
type RouteDraft = {
  id?: string; kind: "standard" | "tour"; nameMn: string; nameEn: string; fromPlace: string; toPlace: string; flightMinutes: string; noteMn: string; noteEn: string;
  pricingItemId: string; showPrice: boolean; packagePrice: string; packageCurrency: string; packageParty: string; noticeMn: string; noticeEn: string; isPublished: boolean; orderIndex: string; stops: StopDraft[];
};
const blankRoute: RouteDraft = { kind: "standard", nameMn: "", nameEn: "", fromPlace: "", toPlace: "", flightMinutes: "", noteMn: "", noteEn: "", pricingItemId: "", showPrice: false, packagePrice: "", packageCurrency: "USD", packageParty: "", noticeMn: "", noticeEn: "", isPublished: true, orderIndex: "100", stops: [] };

const num = (value: string) => (value.trim() === "" ? null : Number(value));

export default function RoutesAdmin({ locale }: { locale: TextLocale }) {
  const w = words[locale];
  const [view, setView] = useState<View>("places");
  const [places, setPlaces] = useState<AdminPlace[]>([]);
  const [routes, setRoutes] = useState<AdminRoute[]>([]);
  const [prices, setPrices] = useState<Price[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [placeDraft, setPlaceDraft] = useState<PlaceDraft | null>(null);
  const [routeDraft, setRouteDraft] = useState<RouteDraft | null>(null);

  const apply = useCallback((data: { places: AdminPlace[]; routes: AdminRoute[]; prices: Price[] }) => { setPlaces(data.places); setRoutes(data.routes); setPrices(data.prices); }, []);
  const reload = useCallback(async () => {
    try { apply(await call<{ places: AdminPlace[]; routes: AdminRoute[]; prices: Price[] }>("/api/admin/routes")); setError(""); }
    catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); } finally { setLoading(false); }
  }, [apply]);

  // First load: state is set from the promise callbacks, not synchronously in the effect.
  useEffect(() => {
    let current = true;
    call<{ places: AdminPlace[]; routes: AdminRoute[]; prices: Price[] }>("/api/admin/routes")
      .then((data) => { if (current) apply(data); })
      .catch((cause: unknown) => { if (current) setError(cause instanceof Error ? cause.message : String(cause)); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [apply]);

  async function run(action: () => Promise<void>, done = w.saved) {
    setBusy(true); setError(""); setNotice("");
    try { await action(); setNotice(done); await reload(); } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); } finally { setBusy(false); }
  }

  function submitPlace(event: FormEvent) {
    event.preventDefault();
    if (!placeDraft) return;
    const { id, ...draft } = placeDraft;
    const body = { kind: draft.kind, nameMn: draft.nameMn, nameEn: draft.nameEn, latitude: num(draft.latitude), longitude: num(draft.longitude), isPublished: draft.isPublished, orderIndex: Number(draft.orderIndex) || 0,
      imageKey: draft.kind === "landing_site" ? draft.imageKey : null, focalX: draft.focalX, focalY: draft.focalY };
    void run(async () => { await call(id ? `/api/admin/route-places/${id}` : "/api/admin/route-places", { method: id ? "PATCH" : "POST", body: JSON.stringify(body) }); setPlaceDraft(null); });
  }
  /** Moves a place up or down among the places of its kind (the home page's Helipads cards follow the landing sites' order). */
  const movePlace = (place: AdminPlace, to: number) => {
    const ids = places.filter((item) => item.kind === place.kind).map((item) => item.id);
    void run(async () => { await call("/api/admin/route-order", { method: "PUT", body: JSON.stringify({ kind: place.kind, ids: moveItem(ids, place.id, to) }) }); });
  };
  const removePlace = (id: string) => { if (window.confirm(w.confirmRemove)) void run(async () => { await call(`/api/admin/route-places/${id}`, { method: "DELETE" }); setPlaceDraft(null); }); };

  function submitRoute(event: FormEvent) {
    event.preventDefault();
    if (!routeDraft) return;
    const { id, ...d } = routeDraft;
    const body = {
      kind: d.kind, nameMn: d.nameMn, nameEn: d.nameEn,
      fromPlace: d.kind === "standard" ? d.fromPlace || null : null, toPlace: d.kind === "standard" ? d.toPlace || null : null,
      flightMinutes: num(d.flightMinutes), noteMn: d.noteMn, noteEn: d.noteEn, pricingItemId: d.pricingItemId || null, showPrice: d.showPrice,
      packagePrice: num(d.packagePrice), packageCurrency: num(d.packagePrice) === null ? null : d.packageCurrency, packageParty: num(d.packagePrice) === null ? null : num(d.packageParty),
      noticeMn: d.noticeMn, noticeEn: d.noticeEn, isPublished: d.isPublished, orderIndex: Number(d.orderIndex) || 0,
      stops: d.stops.map((stop) => ({ position: Number(stop.position) || 1, variant: stop.variant.trim() || null, mn: stop.mn, en: stop.en })),
    };
    void run(async () => { await call(id ? `/api/admin/routes/${id}` : "/api/admin/routes", { method: id ? "PATCH" : "POST", body: JSON.stringify(body) }); setRouteDraft(null); });
  }
  const removeRoute = (id: string) => { if (window.confirm(w.confirmRemove)) void run(async () => { await call(`/api/admin/routes/${id}`, { method: "DELETE" }); setRouteDraft(null); }); };

  const draftFromRoute = (route: AdminRoute): RouteDraft => ({
    id: route.id, kind: route.kind as "standard" | "tour", nameMn: route.nameMn, nameEn: route.nameEn, fromPlace: route.fromPlace ?? "", toPlace: route.toPlace ?? "",
    flightMinutes: route.flightMinutes === null ? "" : String(route.flightMinutes), noteMn: route.noteMn, noteEn: route.noteEn, pricingItemId: route.pricingItemId ?? "", showPrice: route.showPrice,
    packagePrice: route.packagePrice === null ? "" : String(route.packagePrice), packageCurrency: route.packageCurrency ?? "USD", packageParty: route.packageParty === null ? "" : String(route.packageParty),
    noticeMn: route.noticeMn, noticeEn: route.noticeEn, isPublished: route.isPublished, orderIndex: String(route.orderIndex),
    stops: route.stops.map((stop) => ({ position: String(stop.position), variant: stop.variant ?? "", mn: stop.mn, en: stop.en })),
  });
  const placeName = (id: string | null) => { const place = places.find((item) => item.id === id); return place ? (locale === "mn" ? place.nameMn : place.nameEn) : "—"; };
  const plannerPlaces = places.filter((place) => place.kind === "planner");
  const setStop = (index: number, patch: Partial<StopDraft>) => routeDraft && setRouteDraft({ ...routeDraft, stops: routeDraft.stops.map((stop, at) => (at === index ? { ...stop, ...patch } : stop)) });
  const standardRoutes = routes.filter((route) => route.kind === "standard");
  const tours = routes.filter((route) => route.kind === "tour");

  return (
    <section className="admin-panel admin-users">
      <div className="admin-panel-heading"><div><h2>{w.title}</h2><p>{w.intro}</p></div></div>
      <div role="tablist" className="admin-subtabs" aria-label={w.title}>
        {(["places", "routes", "tours"] as const).map((item) => <button key={item} type="button" role="tab" aria-selected={view === item} className={view === item ? "btn" : "admin-link"} onClick={() => { setView(item); setNotice(""); setError(""); }}>{w.tabs[item]}</button>)}
      </div>
      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {notice && <p className="admin-alert success" role="status">{notice}</p>}
      {loading && <div className="admin-empty">{w.loading}</div>}

      {!loading && view === "places" && (placeDraft ? (
        <form className="admin-form" onSubmit={submitPlace}>
          <label>{w.kind}<select value={placeDraft.kind} onChange={(event) => setPlaceDraft({ ...placeDraft, kind: event.target.value as PlaceDraft["kind"] })}><option value="planner">{w.planner}</option><option value="landing_site">{w.landing_site}</option></select></label>
          <label>{w.nameMn}<input required maxLength={120} value={placeDraft.nameMn} onChange={(event) => setPlaceDraft({ ...placeDraft, nameMn: event.target.value })} /></label>
          <label>{w.nameEn}<input required maxLength={120} value={placeDraft.nameEn} onChange={(event) => setPlaceDraft({ ...placeDraft, nameEn: event.target.value })} /></label>
          <label>{w.lat}<input type="number" step="any" min={-90} max={90} required={placeDraft.kind === "planner"} value={placeDraft.latitude} onChange={(event) => setPlaceDraft({ ...placeDraft, latitude: event.target.value })} /></label>
          <label>{w.lng}<input type="number" step="any" min={-180} max={180} required={placeDraft.kind === "planner"} value={placeDraft.longitude} onChange={(event) => setPlaceDraft({ ...placeDraft, longitude: event.target.value })} /></label>
          <label>{w.order}<input type="number" min={0} value={placeDraft.orderIndex} onChange={(event) => setPlaceDraft({ ...placeDraft, orderIndex: event.target.value })} /></label>
          {placeDraft.kind === "landing_site" && (
            <div className="concierge-full">
              <p className="admin-blog__label">{adminText(locale, "padPhoto")} <small>{adminText(locale, "padPhotoHint")}</small></p>
              <ImagePicker locale={locale} imageKey={placeDraft.imageKey} focalX={placeDraft.focalX} focalY={placeDraft.focalY}
                altMn={placeDraft.nameMn} altEn={placeDraft.nameEn} aspectRatio={384 / 566} noAlt
                onChange={(value) => setPlaceDraft({ ...placeDraft, imageKey: value.imageKey, focalX: value.focalX, focalY: value.focalY })} />
            </div>
          )}
          <label className="check"><input type="checkbox" checked={placeDraft.isPublished} onChange={(event) => setPlaceDraft({ ...placeDraft, isPublished: event.target.checked })} />{w.published}</label>
          <p className="concierge-full"><small>{w.placeHelp}</small></p>
          <button className="btn" type="submit" disabled={busy}>{busy ? w.saving : w.save}</button>
          <button className="admin-link" type="button" onClick={() => setPlaceDraft(null)}>{w.cancel}</button>
          {placeDraft.id && <button className="admin-link" type="button" disabled={busy} onClick={() => removePlace(placeDraft.id!)}>{w.remove}</button>}
        </form>
      ) : (
        <>
          <button className="btn" type="button" onClick={() => { setPlaceDraft({ ...blankPlace }); setNotice(""); }}>{w.newPlace}</button>
          <div className="admin-table-wrap"><table className="admin-table"><tbody>{places.map((place) => {
            const same = places.filter((item) => item.kind === place.kind);
            const at = same.indexOf(place);
            const name = locale === "mn" ? place.nameMn : place.nameEn;
            return (
            <tr key={place.id}>
              <td data-label={w.nameEn}><strong>{locale === "mn" ? place.nameMn : place.nameEn}</strong><small>{w[place.kind as "planner" | "landing_site"]}</small></td>
              <td data-label={w.lat}>{place.latitude !== null ? `${place.latitude}, ${place.longitude}` : "—"}</td>
              <td data-label={w.published}><span className="admin-state">{place.isPublished ? w.published : w.hidden}</span></td>
              <td>
                <span className="admin-place-tools">
                  <button type="button" className="admin-icon-button" disabled={busy || at === 0} aria-label={`${adminText(locale, "sectionMoveUp")}: ${name}`} onClick={() => movePlace(place, at - 1)}>↑</button>
                  <button type="button" className="admin-icon-button" disabled={busy || at === same.length - 1} aria-label={`${adminText(locale, "sectionMoveDown")}: ${name}`} onClick={() => movePlace(place, at + 1)}>↓</button>
                  <button type="button" className="admin-link" onClick={() => { setNotice(""); setPlaceDraft({ id: place.id, kind: place.kind as PlaceDraft["kind"], nameMn: place.nameMn, nameEn: place.nameEn, latitude: place.latitude === null ? "" : String(place.latitude), longitude: place.longitude === null ? "" : String(place.longitude), isPublished: place.isPublished, orderIndex: String(place.orderIndex), imageKey: place.imageKey, focalX: place.focalX, focalY: place.focalY }); }}>{w.edit}</button>
                </span>
              </td>
            </tr>
            );
          })}</tbody></table></div>
        </>
      ))}

      {!loading && view !== "places" && routeDraft && (
        <form className="admin-form" onSubmit={submitRoute}>
          <label>{w.nameMn}<input required maxLength={160} value={routeDraft.nameMn} onChange={(event) => setRouteDraft({ ...routeDraft, nameMn: event.target.value })} /></label>
          <label>{w.nameEn}<input required maxLength={160} value={routeDraft.nameEn} onChange={(event) => setRouteDraft({ ...routeDraft, nameEn: event.target.value })} /></label>
          {routeDraft.kind === "standard" ? (
            <>
              <label>{w.from}<select required value={routeDraft.fromPlace} onChange={(event) => setRouteDraft({ ...routeDraft, fromPlace: event.target.value })}><option value="" />{plannerPlaces.map((place) => <option key={place.id} value={place.id}>{placeName(place.id)}</option>)}</select></label>
              <label>{w.to}<select required value={routeDraft.toPlace} onChange={(event) => setRouteDraft({ ...routeDraft, toPlace: event.target.value })}><option value="" />{plannerPlaces.map((place) => <option key={place.id} value={place.id}>{placeName(place.id)}</option>)}</select></label>
              <label>{w.minutes}<input type="number" min={1} max={2000} value={routeDraft.flightMinutes} onChange={(event) => setRouteDraft({ ...routeDraft, flightMinutes: event.target.value })} /></label>
              <label>{w.pricingItem}<select value={routeDraft.pricingItemId} onChange={(event) => setRouteDraft({ ...routeDraft, pricingItemId: event.target.value })}><option value="">{w.noPrice}</option>{prices.map((price) => <option key={price.id} value={price.id}>{locale === "mn" ? price.labelMn : price.labelEn}</option>)}</select></label>
              <label className="check"><input type="checkbox" checked={routeDraft.showPrice} onChange={(event) => setRouteDraft({ ...routeDraft, showPrice: event.target.checked })} />{w.showPrice}</label>
              <label className="concierge-full">{w.noteMn}<textarea rows={2} maxLength={600} value={routeDraft.noteMn} onChange={(event) => setRouteDraft({ ...routeDraft, noteMn: event.target.value })} /></label>
              <label className="concierge-full">{w.noteEn}<textarea rows={2} maxLength={600} value={routeDraft.noteEn} onChange={(event) => setRouteDraft({ ...routeDraft, noteEn: event.target.value })} /></label>
              <p className="concierge-full"><small>{w.routeHelp}</small></p>
            </>
          ) : (
            <>
              <label>{w.tourPrice}<input type="number" min={0} step="any" value={routeDraft.packagePrice} onChange={(event) => setRouteDraft({ ...routeDraft, packagePrice: event.target.value })} /></label>
              <label>{w.currency}<select value={routeDraft.packageCurrency} onChange={(event) => setRouteDraft({ ...routeDraft, packageCurrency: event.target.value })}><option>USD</option><option>MNT</option></select></label>
              <label>{w.party}<input type="number" min={1} max={50} required={routeDraft.packagePrice !== ""} value={routeDraft.packageParty} onChange={(event) => setRouteDraft({ ...routeDraft, packageParty: event.target.value })} /></label>
              <label className="concierge-full">{w.noticeMn}<textarea rows={2} maxLength={400} value={routeDraft.noticeMn} onChange={(event) => setRouteDraft({ ...routeDraft, noticeMn: event.target.value })} /></label>
              <label className="concierge-full">{w.noticeEn}<textarea rows={2} maxLength={400} value={routeDraft.noticeEn} onChange={(event) => setRouteDraft({ ...routeDraft, noticeEn: event.target.value })} /></label>
              <fieldset className="concierge-full"><legend>{w.stops}</legend>
                {routeDraft.stops.map((stop, index) => (
                  <Fragment key={index}>
                    <div className="admin-form">
                      <label>{w.position}<input type="number" min={1} max={30} value={stop.position} onChange={(event) => setStop(index, { position: event.target.value })} /></label>
                      <label>{w.variant}<input maxLength={20} value={stop.variant} onChange={(event) => setStop(index, { variant: event.target.value })} /></label>
                      <label>{w.nameMn}<input required maxLength={120} value={stop.mn} onChange={(event) => setStop(index, { mn: event.target.value })} /></label>
                      <label>{w.nameEn}<input required maxLength={120} value={stop.en} onChange={(event) => setStop(index, { en: event.target.value })} /></label>
                      <button className="admin-link" type="button" onClick={() => setRouteDraft({ ...routeDraft, stops: routeDraft.stops.filter((_, at) => at !== index) })}>{w.remove}</button>
                    </div>
                  </Fragment>
                ))}
                <button className="admin-link" type="button" onClick={() => setRouteDraft({ ...routeDraft, stops: [...routeDraft.stops, { position: String(Math.max(0, ...routeDraft.stops.map((stop) => Number(stop.position) || 0)) + 1), variant: "", mn: "", en: "" }] })}>{w.addStop}</button>
                <p><small>{w.variantHelp} {w.tourHelp}</small></p>
              </fieldset>
            </>
          )}
          <label>{w.order}<input type="number" min={0} value={routeDraft.orderIndex} onChange={(event) => setRouteDraft({ ...routeDraft, orderIndex: event.target.value })} /></label>
          <label className="check"><input type="checkbox" checked={routeDraft.isPublished} onChange={(event) => setRouteDraft({ ...routeDraft, isPublished: event.target.checked })} />{w.published}</label>
          <button className="btn" type="submit" disabled={busy}>{busy ? w.saving : w.save}</button>
          <button className="admin-link" type="button" onClick={() => setRouteDraft(null)}>{w.cancel}</button>
          {routeDraft.id && routeDraft.id !== "khagiin-khar" && <button className="admin-link" type="button" disabled={busy} onClick={() => removeRoute(routeDraft.id!)}>{w.remove}</button>}
        </form>
      )}

      {!loading && view === "routes" && !routeDraft && (
        <>
          <button className="btn" type="button" onClick={() => { setRouteDraft({ ...blankRoute }); setNotice(""); }}>{w.newRoute}</button>
          {standardRoutes.length === 0 ? <div className="admin-empty">{w.none}</div> : (
            <div className="admin-table-wrap"><table className="admin-table"><tbody>{standardRoutes.map((route) => (
              <tr key={route.id}>
                <td data-label={w.nameEn}><strong>{locale === "mn" ? route.nameMn : route.nameEn}</strong><small>{placeName(route.fromPlace)} → {placeName(route.toPlace)}{route.flightMinutes ? ` · ${route.flightMinutes} min` : ""}</small></td>
                <td data-label={w.published}><span className="admin-state">{route.isPublished ? w.published : w.hidden}</span></td>
                <td><button type="button" className="admin-link" onClick={() => { setNotice(""); setRouteDraft(draftFromRoute(route)); }}>{w.edit}</button></td>
              </tr>
            ))}</tbody></table></div>
          )}
        </>
      )}

      {!loading && view === "tours" && !routeDraft && (
        tours.length === 0 ? <div className="admin-empty">{w.none}</div> : (
          <div className="admin-table-wrap"><table className="admin-table"><tbody>{tours.map((tour) => (
            <tr key={tour.id}>
              <td data-label={w.nameEn}><strong>{locale === "mn" ? tour.nameMn : tour.nameEn}</strong><small>{tour.stops.length} {w.stops.toLowerCase()}</small></td>
              <td data-label={w.tourPrice}>{tour.packagePrice !== null ? `${tour.packagePrice.toLocaleString("en-US")} ${tour.packageCurrency} · ${tour.packageParty} ${w.person}` : "—"}</td>
              <td><button type="button" className="admin-link" onClick={() => { setNotice(""); setRouteDraft(draftFromRoute(tour)); }}>{w.edit}</button></td>
            </tr>
          ))}</tbody></table></div>
        )
      )}
    </section>
  );
}
