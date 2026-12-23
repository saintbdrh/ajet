"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { growClose, growOpen } from "@/lib/grow-open";
import { useSwipeClose } from "@/lib/swipe-close";

// The helipad cards. Pressing one grows it into a window with a map, as the service cards do (lib/grow-open.ts); a click with
// Ctrl/Cmd/Shift, or without script, opens Google Maps. A pin and directions show only for coordinates entered on the admin Routes
// screen; a point with a `radius` is just the area, and a site with neither stays a plain card. A pad's position is never guessed.

type Point = { lat: number; lng: number; radius?: number };
export type HelipadCard = {
  id: string; name: string; point: Point | null;
  photo: { src: string; srcSet?: string; style: CSSProperties; slot?: string };
};

/** One pin, or a circle around an area, on a street map. Leaflet loads only when a card is pressed. */
function PadMap({ point, label }: { point: Point; label: string }) {
  const element = useRef<HTMLDivElement>(null);
  const { lat, lng, radius } = point;
  useEffect(() => {
    let disposed = false;
    let map: import("leaflet").Map | undefined;
    let resize: ResizeObserver | undefined;
    void import("leaflet").then(({ default: L }) => {
      if (disposed || !element.current) return;
      const m = map = L.map(element.current, { scrollWheelZoom: false }).setView([lat, lng], 15);
      L.tileLayer(process.env.NEXT_PUBLIC_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: process.env.NEXT_PUBLIC_TILE_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>', maxZoom: 18,
      }).addTo(m);
      if (radius) {
        const gold = getComputedStyle(element.current).getPropertyValue("--ajet-gold").trim();
        const area = L.circle([lat, lng], { radius, color: gold, weight: 3, fillOpacity: 0.25, interactive: false }).addTo(m);
        m.fitBounds(area.getBounds());
      } else L.marker([lat, lng], { interactive: false, keyboard: false, icon: L.divIcon({ className: "map-pick-marker", html: "<span></span>", iconSize: [28, 28], iconAnchor: [14, 34] }) }).addTo(m);
      resize = new ResizeObserver(() => m.invalidateSize());
      resize.observe(element.current);
    }).catch(() => { /* the directions link below still works */ });
    return () => { disposed = true; resize?.disconnect(); map?.remove(); };
  }, [lat, lng, radius]);
  return <div ref={element} className="service-dialog__photo pad-map" role="region" aria-label={label} />;
}

export default function HelipadCards({ pads, labels }: { pads: HelipadCard[]; labels: { close: string; directions: string } }) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  useSwipeClose(dialog, "close");
  const [shown, setShown] = useState<HelipadCard | null>(null);
  const close = () => growClose(dialog.current);

  function peek(pad: HelipadCard, event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    growOpen(dialog.current, event.currentTarget.closest("li"), () => flushSync(() => setShown(pad)));
  }

  return (
    <>
      <ul className="nd-pads">
        {pads.map((pad) => (
          <li key={pad.id} className="nd-pad">
            <img src={pad.photo.src} srcSet={pad.photo.srcSet} style={pad.photo.style} data-slot={pad.photo.slot} sizes="(max-width: 640px) 90vw, 384px" alt="" loading="lazy" width="384" height="566" />
            <div className="nd-pad__body">
              <h3>
                {pad.point
                  ? <a className="nd-stretch" data-ajet-open="" href={`https://www.google.com/maps/search/?api=1&query=${pad.point.lat},${pad.point.lng}`} onClick={(event) => peek(pad, event)}>{pad.name}</a>
                  : pad.name}
              </h3>
            </div>
          </li>
        ))}
      </ul>
      <dialog ref={dialog} className="booking-dialog service-dialog blog-peek" aria-labelledby={titleId}
        onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
        {shown?.point && (
          <div className="booking-dialog__inner">
            <PadMap key={shown.id} point={shown.point} label={shown.name} />
            <div className="booking-dialog__head">
              <h2 id={titleId}>{shown.name}</h2>
              <button type="button" className="booking-dialog__close" aria-label={labels.close} onClick={close}>×</button>
            </div>
            {!shown.point.radius && <a className="nd-button nd-button--small" href={`https://www.google.com/maps/dir/?api=1&destination=${shown.point.lat},${shown.point.lng}`} target="_blank" rel="noreferrer">{labels.directions}</a>}
          </div>
        )}
      </dialog>
    </>
  );
}
