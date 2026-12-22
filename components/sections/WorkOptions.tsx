"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * The Work With Us page as three options (job seekers, partners, investors): one row of buttons, and only the chosen path's photo,
 * description and form below (client request, December 2026). A link to #partners or #investors opens that option; choosing one
 * updates the address so it can be shared. Every form stays mounted, so what someone typed is kept when they look at another option.
 */
export default function WorkOptions({ options, label }: { options: { id: string; label: string; panel: ReactNode }[]; label: string }) {
  const [chosen, setChosen] = useState(options[0].id);

  useEffect(() => {
    const fromHash = () => {
      const id = window.location.hash.slice(1);
      if (options.some((option) => option.id === id)) setChosen(id);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [options]);

  const choose = (id: string) => {
    setChosen(id);
    window.history.replaceState(null, "", `#${id}`);
  };

  return (
    <div className="work-options">
      <div className="fig-wrap">
        <div className="work-options__tabs" role="group" aria-label={label}>
          {options.map((option) => (
            <button key={option.id} type="button" aria-pressed={option.id === chosen} aria-controls={`${option.id}-panel`} onClick={() => choose(option.id)}>
              {option.label}
            </button>
          ))}
        </div>
      </div>
      {options.map((option) => <div key={option.id} id={`${option.id}-panel`} hidden={option.id !== chosen}>{option.panel}</div>)}
    </div>
  );
}
