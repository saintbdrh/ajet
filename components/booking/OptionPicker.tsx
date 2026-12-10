"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

// A short fixed list (country, number of people) in the same Claude Design trigger and pop-over as LocationPicker (lp-* classes in
// identity.css), so every field of a booking bar opens the same way instead of the browser's own drop-down.

export type PickerOption = { value: string; label: string; hint?: string };
const GRID_COLUMNS = 4;

export default function OptionPicker({ label, value, options, placeholder, invalid, narrow, onChange }: {
  label: string;
  value: string;
  options: readonly PickerOption[];
  placeholder?: string;
  invalid?: boolean;
  /** Short values such as numbers: a compact grid that shows them all at once instead of a scrolling list. */
  narrow?: boolean;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));
  const [active, setActive] = useState(selectedIndex);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    const outside = (event: MouseEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, [open]);
  useEffect(() => { if (open) { setActive(selectedIndex); list.current?.focus({ preventScroll: true }); } }, [open, selectedIndex]);
  useEffect(() => { if (open) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" }); }, [active, listId, open]);

  function close(refocus = false) { setOpen(false); if (refocus) trigger.current?.focus({ preventScroll: true }); }
  function choose(index: number) { const option = options[index]; if (option) onChange(option.value); close(true); }
  // A narrow picker is a grid of GRID_COLUMNS numbers that fits without scrolling: up and down move a row, left and right one number.
  const row = narrow ? GRID_COLUMNS : 1;
  const step = (by: number) => setActive((index) => Math.min(options.length - 1, Math.max(0, index + by)));
  function onKey(event: KeyboardEvent<HTMLUListElement>) {
    if (event.key === "ArrowDown") { event.preventDefault(); step(row); }
    else if (event.key === "ArrowUp") { event.preventDefault(); step(-row); }
    else if (narrow && event.key === "ArrowRight") { event.preventDefault(); step(1); }
    else if (narrow && event.key === "ArrowLeft") { event.preventDefault(); step(-1); }
    else if (event.key === "Home") { event.preventDefault(); setActive(0); }
    else if (event.key === "End") { event.preventDefault(); setActive(options.length - 1); }
    else if (event.key === "Enter" || event.key === " ") { event.preventDefault(); choose(active); }
    else if (event.key === "Escape" || event.key === "Tab") { if (event.key === "Escape") event.preventDefault(); close(event.key === "Escape"); }
  }

  return (
    <div className={`lp${open ? " is-open" : ""}`} ref={root}>
      <button ref={trigger} type="button" className="lp-trigger" aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined}
        data-invalid={invalid || undefined} onClick={() => setOpen(!open)}>
        <span className="lp-trigger__label">{label}</span>
        <span className={`lp-trigger__value${selected ? "" : " is-empty"}`}>{selected?.label ?? placeholder}</span>
      </button>
      {open && (
        <div className={`lp-pop${narrow ? " lp-pop--narrow" : ""}`}>
          <ul ref={list} className="lp-list" role="listbox" id={listId} aria-label={label} tabIndex={-1}
            aria-activedescendant={`${listId}-${active}`} onKeyDown={onKey}>
            {options.map((option, index) => (
              <li key={option.value} id={`${listId}-${index}`} role="option" aria-selected={option.value === value}
                className={`lp-opt${index === active ? " is-active" : ""}${option.value === value ? " is-current" : ""}`}
                onMouseEnter={() => setActive(index)} onClick={() => choose(index)}>
                <span className="lp-opt__main">{option.label}{option.hint && <small>{option.hint}</small>}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
