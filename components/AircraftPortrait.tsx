"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { Locale } from "@/lib/i18n";
import type { StudioControls } from "@/components/StudioCanvas";

const StudioCanvas = dynamic(() => import("@/components/StudioCanvas"), { ssr: false });
const views = [
  { en: "Profile", mn: "Хажуу", angle: -Math.PI / 2 },
  { en: "Front", mn: "Урд", angle: Math.PI },
  { en: "Rear", mn: "Ард", angle: 0 },
] as const;

/**
 * Runs `start` once the page has finished loading and the browser is idle (or after a short limit).
 * The 3D engine is about a megabyte of script that blocks the phone for seconds while it starts, so it
 * must not compete with loading the page; the model still appears on its own a moment later.
 */
function afterLoadWhenIdle(start: () => void): () => void {
  // Safari has no requestIdleCallback, so both calls are optional here.
  const idle = window as Window & { requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number; cancelIdleCallback?: (handle: number) => void };
  let cancelled = false;
  let handle = 0;
  const run = () => { if (!cancelled) start(); };
  const schedule = () => {
    handle = idle.requestIdleCallback ? idle.requestIdleCallback(run, { timeout: 2500 }) : window.setTimeout(run, 800);
  };
  if (document.readyState === "complete") schedule(); else window.addEventListener("load", schedule, { once: true });
  return () => {
    cancelled = true;
    window.removeEventListener("load", schedule);
    if (idle.cancelIdleCallback) idle.cancelIdleCallback(handle); else window.clearTimeout(handle);
  };
}

export default function AircraftPortrait({ locale }: { locale: Locale }) {
  const mn = locale === "mn";
  const [active, setActive] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [preset, setPreset] = useState<number | null>(null);
  const wrapper = useRef<HTMLDivElement>(null);
  const controls = useRef<StudioControls | null>(null);
  const ready = useCallback(() => { setLoaded(true); setFailed(false); }, []);
  const error = useCallback(() => { setFailed(true); setActive(false); setLoaded(false); }, []);
  const interact = useCallback(() => { setPlaying(false); setPreset(null); }, []);

  useEffect(() => {
    if (!wrapper.current) return;
    let cancelStart = () => {};
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      cancelStart = afterLoadWhenIdle(() => setActive(true));
    }, { rootMargin: "150px" });
    observer.observe(wrapper.current);
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const changed = () => setFullscreen(document.fullscreenElement === wrapper.current);
    document.addEventListener("fullscreenchange", changed);
    return () => { observer.disconnect(); cancelStart(); document.removeEventListener("fullscreenchange", changed); };
  }, []);

  useEffect(() => {
    if (!active || loaded) return;
    const timer = window.setTimeout(error, 45000);
    return () => window.clearTimeout(timer);
  }, [active, loaded, error]);

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await wrapper.current?.requestFullscreen();
    } catch { /* Fullscreen may be unavailable on a mobile browser; the full model remains in frame. */ }
  }
  function togglePlayback() { setPlaying((current) => !current); }

  return <div id="aircraft-viewer" className="aircraft-portrait studio-viewer" ref={wrapper}>
    <div className="portrait-meta"><span>A-JET / EC145</span><span>{mn ? "СТУДИ · 360°" : "THE STUDIO · 360°"}</span></div>
    <div className="studio-stage" aria-busy={active && !loaded}>
      {active && !failed && <div className="studio-live" style={{ opacity: loaded ? 1 : 0 }}><StudioCanvas locale={locale} playing={playing} controls={controls} onReady={ready} onError={error} onInteract={interact} /></div>}
      {active && !loaded && !failed && <p className="studio-loading" role="status">{mn ? "Студи ачаалж байна…" : "Preparing the studio…"}</p>}
    </div>
    <div className="studio-controls">
      <div className="studio-views" role="group" aria-label={mn ? "Харах өнцөг" : "Aircraft views"}>
        {views.map((view, index) => <button key={view.en} type="button" disabled={!loaded} aria-pressed={preset === index} onClick={() => { setPlaying(false); setPreset(index); controls.current?.view(view.angle); }}>{view[locale]}</button>)}
      </div>
      <div className="studio-tools" role="group" aria-label={mn ? "Студийн удирдлага" : "Studio controls"}>
        <button type="button" onClick={togglePlayback} disabled={!loaded} aria-pressed={playing}>{playing ? (mn ? "Түр зогсоох" : "Pause motion") : (mn ? "Хөдөлгөх" : "Play motion")}</button>
        <button type="button" disabled={!loaded} aria-label={mn ? "Томруулах" : "Zoom in"} onClick={() => { setPlaying(false); controls.current?.zoom(.85); }}>＋</button>
        <button type="button" disabled={!loaded} aria-label={mn ? "Жижигрүүлэх" : "Zoom out"} onClick={() => { setPlaying(false); controls.current?.zoom(1.18); }}>−</button>
        <button type="button" disabled={!loaded} onClick={() => { setPlaying(false); setPreset(null); controls.current?.reset(); }}>{mn ? "Бүтнээр харах" : "Fit aircraft"}</button>
        <button type="button" onClick={toggleFullscreen}>{fullscreen ? (mn ? "Жижгэрүүлэх" : "Exit fullscreen") : (mn ? "Бүтэн дэлгэц" : "Fullscreen")}</button>
      </div>
    </div>
    <div className="studio-caption">
      <p role="status">{failed ? (mn ? "3D ачаалагдсангүй. Дахин оролдоно уу." : "The 3D view could not load. Please retry.") : (mn ? "Чирж эргүүлнэ · Сумтай товчоор өнцөг солино · 30 секундийн удаан хөдөлгөөн" : "Drag to orbit · Arrow keys to explore · A slow 30-second studio sweep")}</p>
      <div>{failed && <button type="button" onClick={() => { setFailed(false); setActive(true); }}>{mn ? "Дахин оролдох" : "Retry 3D"}</button>}</div>
    </div>
  </div>;
}
