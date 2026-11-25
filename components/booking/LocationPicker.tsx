"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { administrativePlace, areaByCode, placeName, searchPlaces, type FlightLocation } from "@/lib/flight-locations";
import type { Locale } from "@/lib/i18n";
import { mongoliaLocations } from "@/lib/mongolia-locations";

// One departure or destination field of the booking form: a button showing the chosen place, which opens a searchable list of
// Ulaanbaatar, the 21 aimags and their soums (an aimag opens to its soums), and "Enter another location" for anything not listed.
// Keyboard: type to search, arrow keys to move, Enter to choose, → to open an aimag, ← to go back, Escape to close.

const text = {
  mn: {
    choose: "Байршил сонгох", search: "Аймаг, сум, дүүргээр хайх", soums: "Сумууд", districts: "Дүүргүүд", back: "Бүх аймаг",
    whole: "бүхэлдээ", custom: "Бусад байршил оруулах", customTitle: "Өөр байршил", name: "Байршлын нэр", namePh: "Жишээ: Хагийн Хар нуур",
    region: "Аймаг / бүс (заавал биш)", regionPh: "Жишээ: Төв аймаг", landing: "Буух газрын тайлбар (заавал биш)", landingPh: "Тэгш талбай, гол, зам, барилгаас зай гэх мэт",
    notes: "Нэмэлт тэмдэглэл (заавал биш)", save: "Хадгалах", cancel: "Болих", needName: "Байршлын нэрээ бичнэ үү.", none: "Олдсонгүй. Доорх “Бусад байршил оруулах”-аар бичнэ үү.",
    open: "сумууд", close: "Хаах",
  },
  en: {
    choose: "Choose a place", search: "Search aimag, soum or district", soums: "Soums", districts: "Districts", back: "All aimags",
    whole: "(whole area)", custom: "Enter another location", customTitle: "Another location", name: "Location name", namePh: "For example: Khagiin Khar Lake",
    region: "Aimag / region (optional)", regionPh: "For example: Töv aimag", landing: "Landing site description (optional)", landingPh: "Flat ground, river, roads, distance to buildings",
    notes: "Additional notes (optional)", save: "Save", cancel: "Cancel", needName: "Please enter the location name.", none: "No match. Use “Enter another location” below.",
    open: "soums", close: "Close",
  },
} as const;

type Row =
  | { kind: "place"; key: string; provinceCode: string; soumCode?: string; label: string; hint: string; drill: boolean }
  | { kind: "back"; key: string }
  | { kind: "custom"; key: string };

export default function LocationPicker({ locale, label, value, onChange, entryId, invalid }: {
  locale: Locale; label: string; value: FlightLocation | null; onChange: (place: FlightLocation) => void; entryId: string; invalid?: boolean;
}) {
  const t = text[locale];
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [area, setArea] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const [custom, setCustom] = useState<null | { name: string; region: string; landing: string; notes: string; error: boolean }>(null);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();

  const rows: Row[] = useMemo(() => {
    const customRow: Row = { kind: "custom", key: "custom" };
    if (query.trim()) {
      return [...searchPlaces(query, locale).map((option): Row => ({ kind: "place", key: option.key, provinceCode: option.provinceCode, soumCode: option.soumCode, label: option.label, hint: option.hint, drill: false })), customRow];
    }
    const current = area ? areaByCode.get(area) : undefined;
    if (current) {
      const subWord = current.kind === "capital" ? (locale === "mn" ? "дүүрэг" : "District") : (locale === "mn" ? "сум" : "Soum");
      return [
        { kind: "back", key: "back" },
        { kind: "place", key: current.code, provinceCode: current.code, label: `${placeName(current, undefined, locale)} ${t.whole}`, hint: "", drill: false },
        ...current.subs.map((sub): Row => ({ kind: "place", key: sub.code, provinceCode: current.code, soumCode: sub.code, label: `${sub[locale]} ${subWord}`, hint: current[locale], drill: false })),
        customRow,
      ];
    }
    return [...mongoliaLocations.map((item): Row => ({ kind: "place", key: item.code, provinceCode: item.code, label: placeName(item, undefined, locale), hint: `${item.subs.length} ${item.kind === "capital" ? t.districts.toLowerCase() : t.soums.toLowerCase()}`, drill: true })), customRow];
  }, [query, area, locale, t]);

  // A new search or another aimag starts the highlight at the top again.
  const search = (value: string) => { setQuery(value); setActive(0); };
  const openArea = (code: string | null) => { setArea(code); setActive(0); };
  useEffect(() => {
    if (!open) return;
    const outside = (event: MouseEvent) => {
      if (root.current?.contains(event.target as Node)) return;
      setOpen(false); setQuery(""); setArea(null); setCustom(null); setActive(0);
    };
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, [open]);
  useEffect(() => { if (open && !custom) input.current?.focus(); }, [open, custom, area]);
  // Keep the highlighted row in view while moving with the keyboard.
  useEffect(() => { if (open) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" }); }, [active, listId, open]);

  function close() { setOpen(false); search(""); openArea(null); setCustom(null); }
  function choose(row: Row) {
    if (row.kind === "back") { openArea(null); return; }
    if (row.kind === "custom") {
      const current = value?.type === "custom" ? value : null;
      setCustom({ name: current?.locationName ?? query.trim(), region: current?.region ?? "", landing: current?.landing ?? "", notes: current?.notes ?? "", error: false });
      return;
    }
    const place = administrativePlace(entryId, row.provinceCode, row.soumCode, locale);
    if (place) { onChange(place); close(); }
  }
  function saveCustom() {
    if (!custom) return;
    if (custom.name.trim().length < 2) { setCustom({ ...custom, error: true }); return; }
    onChange({
      id: entryId, type: "custom", locationName: custom.name.trim().slice(0, 120), region: custom.region.trim().slice(0, 80) || undefined,
      landing: custom.landing.trim().slice(0, 300) || undefined, notes: custom.notes.trim().slice(0, 300) || undefined,
    });
    close();
  }
  function onKey(event: KeyboardEvent<HTMLInputElement>) {
    const row = rows[active];
    if (event.key === "ArrowDown") { event.preventDefault(); setActive((index) => Math.min(rows.length - 1, index + 1)); }
    else if (event.key === "ArrowUp") { event.preventDefault(); setActive((index) => Math.max(0, index - 1)); }
    else if (event.key === "Enter") { event.preventDefault(); if (row) choose(row); }
    else if (event.key === "ArrowRight" && row?.kind === "place" && row.drill && !query) { event.preventDefault(); openArea(row.provinceCode); }
    else if (event.key === "ArrowLeft" && area && !query) { event.preventDefault(); openArea(null); }
    else if (event.key === "Escape") { event.preventDefault(); close(); }
  }

  return (
    <div className={`lp${open ? " is-open" : ""}`} ref={root}>
      <button type="button" className="lp-trigger" aria-haspopup="dialog" aria-expanded={open} data-invalid={invalid || undefined} onClick={() => (open ? close() : setOpen(true))}>
        <span className="lp-trigger__label">{label}</span>
        <span className={`lp-trigger__value${value ? "" : " is-empty"}`}>{value?.locationName ?? t.choose}</span>
        {value?.type === "custom" && value.region && <span className="lp-trigger__hint">{value.region}</span>}
      </button>
      {open && (
        <div className="lp-pop" role="dialog" aria-label={label}>
          {custom ? (
            <div className="lp-custom">
              <p className="lp-custom__title">{t.customTitle}</p>
              <label>{t.name}<input autoFocus maxLength={120} value={custom.name} placeholder={t.namePh} aria-invalid={custom.error || undefined}
                onChange={(event) => setCustom({ ...custom, name: event.target.value, error: false })} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); saveCustom(); } if (event.key === "Escape") close(); }} /></label>
              {custom.error && <p className="lp-error" role="alert">{t.needName}</p>}
              <label>{t.region}<input maxLength={80} value={custom.region} placeholder={t.regionPh} onChange={(event) => setCustom({ ...custom, region: event.target.value })} /></label>
              <label>{t.landing}<input maxLength={300} value={custom.landing} placeholder={t.landingPh} onChange={(event) => setCustom({ ...custom, landing: event.target.value })} /></label>
              <label>{t.notes}<input maxLength={300} value={custom.notes} onChange={(event) => setCustom({ ...custom, notes: event.target.value })} /></label>
              <div className="lp-custom__actions">
                <button type="button" className="hb-link" onClick={() => setCustom(null)}>{t.cancel}</button>
                <button type="button" className="hb-solid" onClick={saveCustom}>{t.save}</button>
              </div>
            </div>
          ) : (
            <>
              <div className="hb-search">
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M20 20l-3.5-3.5M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z" /></svg>
                <input ref={input} type="search" role="combobox" aria-expanded="true" aria-controls={listId} aria-autocomplete="list"
                  aria-activedescendant={rows[active] ? `${listId}-${active}` : undefined} autoComplete="off" value={query}
                  placeholder={t.search} aria-label={t.search} onChange={(event) => search(event.target.value)} onKeyDown={onKey} />
              </div>
              {query.trim() && rows.length === 1 && <p className="hb-empty">{t.none}</p>}
              <ul className="lp-list" role="listbox" id={listId} aria-label={label}>
                {rows.map((row, index) => {
                  const selected = row.kind === "place" && !!value && value.type === "administrative" && (value.soumCode ?? value.provinceCode) === (row.soumCode ?? row.provinceCode);
                  return (
                    <li key={row.key} id={`${listId}-${index}`} role="option" aria-selected={index === active}
                      className={`lp-opt lp-opt--${row.kind}${index === active ? " is-active" : ""}${selected ? " is-current" : ""}`}
                      onMouseEnter={() => setActive(index)} onClick={() => choose(row)}>
                      {row.kind === "back" && <span className="lp-opt__main">← {t.back}</span>}
                      {row.kind === "custom" && <span className="lp-opt__main">+ {t.custom}</span>}
                      {row.kind === "place" && (
                        <>
                          <span className="lp-opt__main">{row.label}{row.hint && <small>{row.hint}</small>}</span>
                          {row.drill && (
                            <button type="button" className="lp-opt__drill" tabIndex={-1} aria-label={`${row.label}: ${t.open}`}
                              onClick={(event) => { event.stopPropagation(); openArea(row.provinceCode); }}>›</button>
                          )}
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}
