"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";

// One point on a map: click the map or drag the pin, type latitude and longitude (or paste "47.92, 106.92"), or search the places
// the site already knows. Used by the booking pop-up ("choose on the map") and the admin coordinate tool. No address search service
// is called: what the visitor types never leaves the site. Leaflet loads only when the picker opens.

export type MapPoint = { lat: number; lng: number };
export type KnownPlace = { name: string; lat: number; lng: number };

const text = {
  mn: {
    search: "Газрын нэр эсвэл координат (47.92, 106.92)", lat: "Өргөрөг", lng: "Уртраг", apply: "Координат оруулах", none: "Олдсонгүй",
    invalid: "Өргөрөг −90…90, уртраг −180…180 байх ёстой.", hint: "Газрын зураг дээр дарж эсвэл тэмдгийг чирж цэгээ сонгоно уу.",
    satellite: "Хиймэл дагуул", map: "Газрын зураг", loading: "Газрын зургийг ачаалж байна…", failed: "Газрын зураг ачаалагдсангүй. Координатаа гараар оруулна уу.",
    open: "Google Maps-д нээх",
  },
  en: {
    search: "Place name or coordinates (47.92, 106.92)", lat: "Latitude", lng: "Longitude", apply: "Use coordinates", none: "No match",
    invalid: "Latitude must be −90…90 and longitude −180…180.", hint: "Click the map or drag the pin to choose the point.",
    satellite: "Satellite", map: "Map", loading: "Loading the map…", failed: "The map could not load. Enter the coordinates by hand.",
    open: "Open in Google Maps",
  },
} as const;

export const validPoint = (lat: number, lng: number) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
const round = (value: number) => Math.round(value * 1e5) / 1e5;
/** "47.9213, 106.9057" or "47.9213 106.9057" → a point, or null. */
export function parsePoint(value: string): MapPoint | null {
  const match = value.trim().match(/^(-?[0-9]+(?:[.,][0-9]+)?)[\s,;]+(-?[0-9]+(?:[.,][0-9]+)?)$/);
  if (!match) return null;
  const lat = Number(match[1].replace(",", ".")), lng = Number(match[2].replace(",", "."));
  return validPoint(lat, lng) ? { lat: round(lat), lng: round(lng) } : null;
}
export const formatPoint = (point: MapPoint) => `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`;
export const mapsLink = (point: MapPoint) => `https://www.google.com/maps/search/?api=1&query=${point.lat},${point.lng}`;

export default function MapPicker({ locale, value, onChange, places = [], className }: {
  locale: Locale; value: MapPoint | null; onChange: (point: MapPoint) => void; places?: KnownPlace[]; className?: string;
}) {
  const t = text[locale];
  const element = useRef<HTMLDivElement>(null);
  const map = useRef<import("leaflet").Map | null>(null);
  const marker = useRef<import("leaflet").Marker | null>(null);
  const tiles = useRef<import("leaflet").TileLayer | null>(null);
  const change = useRef(onChange);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [theme, setTheme] = useState<"satellite" | "map">("map");
  const [query, setQuery] = useState("");
  const [fields, setFields] = useState({ lat: value ? String(value.lat) : "", lng: value ? String(value.lng) : "" });
  const [problem, setProblem] = useState("");
  useEffect(() => { change.current = onChange; }, [onChange]);
  useEffect(() => { if (value) setFields({ lat: String(value.lat), lng: String(value.lng) }); }, [value]);

  const pick = (lat: number, lng: number) => { if (validPoint(lat, lng)) { setProblem(""); change.current({ lat: round(lat), lng: round(lng) }); } };

  useEffect(() => {
    let disposed = false;
    let resize: ResizeObserver | undefined;
    void import("leaflet").then(({ default: L }) => {
      if (disposed || !element.current) return;
      const m = L.map(element.current, { scrollWheelZoom: true, minZoom: 2, worldCopyJump: true }).setView(value ? [value.lat, value.lng] : [47.4, 103.6], value ? 11 : 5);
      map.current = m;
      m.on("click", (event) => { const p = event.latlng.wrap(); pick(p.lat, p.lng); });
      resize = new ResizeObserver(() => m.invalidateSize());
      resize.observe(element.current);
      setReady(true);
    }).catch(() => setFailed(true));
    return () => { disposed = true; resize?.disconnect(); map.current?.remove(); map.current = null; marker.current = null; tiles.current = null; };
    // The map is built once; the point and tiles are kept in step below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ready) return;
    let disposed = false;
    void import("leaflet").then(({ default: L }) => {
      const m = map.current;
      if (disposed || !m) return;
      if (tiles.current) m.removeLayer(tiles.current);
      const url = theme === "satellite"
        ? process.env.NEXT_PUBLIC_SATELLITE_TILE_URL || "https://services.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        : process.env.NEXT_PUBLIC_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
      const attribution = theme === "satellite"
        ? process.env.NEXT_PUBLIC_SATELLITE_ATTRIBUTION || 'Imagery &copy; <a href="https://www.esri.com/">Esri</a>, Maxar, Earthstar Geographics'
        : process.env.NEXT_PUBLIC_TILE_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
      tiles.current = L.tileLayer(url, { attribution, maxZoom: 18 }).on("tileerror", () => setFailed(true)).addTo(m);
    });
    return () => { disposed = true; };
  }, [ready, theme]);

  useEffect(() => {
    if (!ready) return;
    void import("leaflet").then(({ default: L }) => {
      const m = map.current;
      if (!m) return;
      if (!value) { marker.current?.remove(); marker.current = null; return; }
      if (!marker.current) {
        marker.current = L.marker([value.lat, value.lng], {
          draggable: true, autoPan: true, keyboard: true,
          icon: L.divIcon({ className: "map-pick-marker", html: "<span></span>", iconSize: [28, 28], iconAnchor: [14, 28] }),
        }).on("dragend", () => { const p = marker.current!.getLatLng().wrap(); pick(p.lat, p.lng); }).addTo(m);
      } else marker.current.setLatLng([value.lat, value.lng]);
      if (!m.getBounds().contains([value.lat, value.lng])) m.setView([value.lat, value.lng], Math.max(m.getZoom(), 9));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, value?.lat, value?.lng]);

  const typed = parsePoint(query);
  const matches = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return needle && !typed ? places.filter((place) => place.name.toLocaleLowerCase().includes(needle)).slice(0, 8) : [];
  }, [places, query, typed]);
  const go = (point: MapPoint, zoom = 12) => { pick(point.lat, point.lng); map.current?.setView([point.lat, point.lng], zoom); setQuery(""); };

  function applyFields() {
    const lat = Number(fields.lat.replace(",", ".")), lng = Number(fields.lng.replace(",", "."));
    if (!fields.lat.trim() || !fields.lng.trim() || !validPoint(lat, lng)) { setProblem(t.invalid); return; }
    go({ lat, lng });
  }

  return (
    <div className={`map-pick${className ? ` ${className}` : ""}`}>
      <div className="map-pick__search">
        <input type="search" value={query} placeholder={t.search} aria-label={t.search} autoComplete="off"
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            if (typed) go(typed); else if (matches[0]) go(matches[0]);
          }} />
        {(typed || matches.length > 0 || query.trim()) && (
          <ul className="map-pick__results">
            {typed && <li><button type="button" onClick={() => go(typed)}>⌖ {formatPoint(typed)}</button></li>}
            {matches.map((place) => <li key={`${place.name}-${place.lat}`}><button type="button" onClick={() => go(place)}>{place.name}<small>{formatPoint(place)}</small></button></li>)}
            {!typed && matches.length === 0 && <li className="map-pick__none">{t.none}</li>}
          </ul>
        )}
      </div>
      <div className="map-pick__stage">
        <div ref={element} className="map-pick__map" role="application" aria-label={t.hint} />
        <div className="map-pick__themes" role="group">
          <button type="button" aria-pressed={theme === "map"} onClick={() => setTheme("map")}>{t.map}</button>
          <button type="button" aria-pressed={theme === "satellite"} onClick={() => setTheme("satellite")}>{t.satellite}</button>
        </div>
        {(!ready || failed) && <p className="map-pick__status" role="status">{failed ? t.failed : t.loading}</p>}
      </div>
      <p className="map-pick__hint">{t.hint}</p>
      <div className="map-pick__fields">
        <label>{t.lat}<input inputMode="decimal" value={fields.lat} placeholder="47.92" onChange={(event) => setFields({ ...fields, lat: event.target.value })} /></label>
        <label>{t.lng}<input inputMode="decimal" value={fields.lng} placeholder="106.92" onChange={(event) => setFields({ ...fields, lng: event.target.value })} /></label>
        <button type="button" onClick={applyFields}>{t.apply}</button>
      </div>
      {problem && <p className="map-pick__problem" role="alert">{problem}</p>}
      {value && <p className="map-pick__chosen"><strong>{formatPoint(value)}</strong> <a href={mapsLink(value)} target="_blank" rel="noreferrer">{t.open}</a></p>}
    </div>
  );
}
