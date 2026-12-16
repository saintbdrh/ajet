"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { PanelHead, Sheet } from "@/components/booking/FieldPanel";

// A short fixed list (country) in the same Claude Design trigger and pop-over as LocationPicker (lp-* classes in
// identity.css), so every field of a booking bar opens the same way instead of the browser's own drop-down.

/** `flag`: a small picture before the label (public/img/flags). */
export type PickerOption = { value: string; label: string; hint?: string; flag?: string };

export default function OptionPicker({ label, title, value, options, placeholder, invalid, closeLabel, onChange }: {
  label: string;
  /** The panel's title (default: the placeholder). */
  title?: string;
  value: string;
  options: readonly PickerOption[];
  placeholder?: string;
  invalid?: boolean;
  /** The panel gets a title with this close button. */
  closeLabel?: string;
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
  useEffect(() => { if (open) list.current?.focus({ preventScroll: true }); }, [open]);
  useEffect(() => { if (open) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" }); }, [active, listId, open]);

  function close(refocus = false) { setOpen(false); if (refocus) trigger.current?.focus({ preventScroll: true }); }
  function choose(index: number) { const option = options[index]; if (option) onChange(option.value); close(true); }
  const step = (by: number) => setActive((index) => Math.min(options.length - 1, Math.max(0, index + by)));
  function onKey(event: KeyboardEvent<HTMLUListElement>) {
    if (event.key === "ArrowDown") { event.preventDefault(); step(1); }
    else if (event.key === "ArrowUp") { event.preventDefault(); step(-1); }
    else if (event.key === "Home") { event.preventDefault(); setActive(0); }
    else if (event.key === "End") { event.preventDefault(); setActive(options.length - 1); }
    else if (event.key === "Enter" || event.key === " ") { event.preventDefault(); choose(active); }
    else if (event.key === "Escape" || event.key === "Tab") { if (event.key === "Escape") event.preventDefault(); close(event.key === "Escape"); }
  }

  return (
    <div className={`lp${open ? " is-open" : ""}`} ref={root}>
      <button ref={trigger} type="button" className="lp-trigger" aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined}
        data-invalid={invalid || undefined} onClick={() => { if (!open) setActive(selectedIndex); setOpen(!open); }}>
        <span className="lp-trigger__label">{label}</span>
        <span className={`lp-trigger__value${selected ? "" : " is-empty"}`}>{selected?.label ?? placeholder}</span>
      </button>
      {open && (
        <Sheet className="lp-pop" label={label} onClose={() => close(true)}>
          {closeLabel && <PanelHead title={title ?? placeholder ?? label} close={closeLabel} onClose={() => close(true)} />}
          <ul ref={list} className="lp-list" role="listbox" id={listId} aria-label={label} tabIndex={-1}
            aria-activedescendant={`${listId}-${active}`} onKeyDown={onKey}>
            {options.map((option, index) => (
              <li key={option.value} id={`${listId}-${index}`} role="option" aria-selected={option.value === value}
                className={`lp-opt${index === active ? " is-active" : ""}${option.value === value ? " is-current" : ""}`}
                onMouseEnter={() => setActive(index)} onClick={() => choose(index)}>
                {option.flag && <img className="lp-opt__flag" src={option.flag} alt="" width="30" height="20" />}
                <span className="lp-opt__main">{option.label}{option.hint && <small>{option.hint}</small>}</span>
              </li>
            ))}
          </ul>
        </Sheet>
      )}
    </div>
  );
}
