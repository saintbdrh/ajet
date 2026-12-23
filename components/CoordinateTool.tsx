"use client";

import { useMemo, useState } from "react";
import MapPicker, { formatPoint, mapsLink, type KnownPlace, type MapPoint } from "@/components/MapPicker";
import type { AdminQuote } from "@/lib/admin-types";
import type { TextLocale } from "@/lib/i18n";
import { referencePlaces } from "@/lib/planner";

// The admin Coordinates screen (client brief 10.2): search a place or coordinates on the map, look at it, pick the exact point and
// link it to a request as its landing point. Points a visitor chose on the map in their request are offered in the search.
// Saving goes through PATCH /api/admin/quotes (action "coordinates"); the point shows on the request page with a map link.

const text = {
  mn: {
    title: "Координат хайх", intro: "Газрын зураг дээр байршил хайж, координатыг нь хараад, сонгосон цэгийг хүсэлттэй холбоно.",
    request: "Хүсэлт", choose: "Хүсэлт сонгох", label: "Цэгийн нэр (заавал биш)", labelPh: "Жишээ: Голын эрэг дээрх талбай",
    save: "Хүсэлттэй холбох", saving: "Хадгалж байна…", clear: "Холбоосыг арилгах", current: "Одоо холбогдсон цэг", none: "Цэг холбоогүй",
    needRequest: "Эхлээд хүсэлтээ сонгоно уу.", needPoint: "Газрын зураг дээр цэгээ сонгоно уу.", visitor: "Үйлчлүүлэгчийн сонгосон цэг",
  },
  en: {
    title: "Find coordinates", intro: "Search a place on the map, see its coordinates, and link the chosen point to a request.",
    request: "Request", choose: "Choose a request", label: "Name of the point (optional)", labelPh: "For example: Field by the river",
    save: "Link to the request", saving: "Saving…", clear: "Remove the link", current: "Point linked now", none: "No point linked",
    needRequest: "Choose the request first.", needPoint: "Choose a point on the map.", visitor: "Point chosen by the client",
  },
} as const;

const pointOf = (quote: AdminQuote | undefined): MapPoint | null =>
  quote && quote.landing_lat != null && quote.landing_lng != null ? { lat: quote.landing_lat, lng: quote.landing_lng } : null;

export default function CoordinateTool({ locale, quotes, initialId = "", busy, onSave }: {
  locale: TextLocale; quotes: AdminQuote[]; initialId?: string; busy: boolean;
  onSave: (id: string, point: MapPoint | null, label: string) => Promise<void>;
}) {
  const t = text[locale];
  const [id, setId] = useState(initialId);
  const selected = quotes.find((item) => item.id === id);
  const [point, setPoint] = useState<MapPoint | null>(() => pointOf(selected));
  const [label, setLabel] = useState(selected?.landing_label ?? "");
  const [problem, setProblem] = useState("");

  // Search: the built-in places, and every point a client chose on the map in a request.
  const places = useMemo<KnownPlace[]>(() => {
    const visitorPoints = quotes.flatMap((quote) => [quote.departure, ...(quote.stops ?? [])]
      .filter((place): place is NonNullable<typeof place> => !!place && place.lat != null && place.lng != null)
      .map((place) => ({ name: `${place.locationName} · ${quote.id}`, lat: place.lat!, lng: place.lng! })));
    return [...referencePlaces.map((place) => ({ name: place[locale], lat: place.lat, lng: place.lng })), ...visitorPoints];
  }, [quotes, locale]);
  const open = quotes.filter((item) => !["closed", "declined", "expired", "completed"].includes(item.status));
  const clientPoints = selected ? [selected.departure, ...(selected.stops ?? [])].filter((place) => place?.lat != null && place?.lng != null) : [];

  function pick(next: string) {
    setId(next); setProblem("");
    const quote = quotes.find((item) => item.id === next);
    setPoint(pointOf(quote)); setLabel(quote?.landing_label ?? "");
  }
  async function save(clear = false) {
    if (!id) { setProblem(t.needRequest); return; }
    if (!clear && !point) { setProblem(t.needPoint); return; }
    setProblem("");
    await onSave(id, clear ? null : point, clear ? "" : label.trim());
    if (clear) { setPoint(null); setLabel(""); }
  }

  const linked = pointOf(selected);
  return (
    <section className="admin-panel coordinate-tool">
      <div className="admin-panel-heading"><div><h2>{t.title}</h2><p>{t.intro}</p></div></div>
      <div className="coordinate-tool__bar">
        <label>{t.request}
          <select value={id} onChange={(event) => pick(event.target.value)}>
            <option value="">{t.choose}</option>
            {open.map((item) => <option key={item.id} value={item.id}>{item.id} · {item.name} · {item.origin} → {item.destination} · {item.flight_date}</option>)}
          </select>
        </label>
        <p className="coordinate-tool__current">
          {t.current}: {linked ? <><strong>{selected?.landing_label ? `${selected.landing_label} · ` : ""}{formatPoint(linked)}</strong> <a href={mapsLink(linked)} target="_blank" rel="noreferrer">↗</a></> : t.none}
        </p>
      </div>
      {clientPoints.length > 0 && (
        <p className="coordinate-tool__client">{t.visitor}:{" "}
          {clientPoints.map((place) => (
            <button key={place!.id} type="button" className="admin-link" onClick={() => setPoint({ lat: place!.lat!, lng: place!.lng! })}>
              {place!.locationName} ({formatPoint({ lat: place!.lat!, lng: place!.lng! })})
            </button>
          ))}
        </p>
      )}
      <MapPicker key={id || "none"} locale={locale} value={point} places={places} onChange={setPoint} className="map-pick--admin" />
      <div className="coordinate-tool__save">
        <label>{t.label}<input maxLength={120} value={label} placeholder={t.labelPh} onChange={(event) => setLabel(event.target.value)} /></label>
        <button type="button" className="btn sm" disabled={busy} onClick={() => void save()}>{busy ? t.saving : t.save}</button>
        {linked && <button type="button" className="admin-link danger" disabled={busy} onClick={() => void save(true)}>{t.clear}</button>}
      </div>
      {problem && <p className="admin-alert error" role="alert">{problem}</p>}
    </section>
  );
}
