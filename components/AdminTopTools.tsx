"use client";

import { useEffect, useRef, useState } from "react";
import AdminIcon from "@/components/AdminIcon";
import { adminStatusText } from "@/lib/admin-dictionary";
import type { TextLocale } from "@/lib/i18n";
import { formatShortMoment } from "@/lib/format";

export type TopTarget = { tab: string; requestId?: string };
type Hit = { kind: "request" | "customer" | "application" | "staff" | "aircraft" | "destination"; id: string; title: string; detail: string; status?: string };
type BellItem = { key: string; kind: "new_request" | "client_approved" | "client_declined" | "application" | "failed_message" | "shop_order" | "inquiry"; at: string; title: string; ref: string; status?: string; handled?: boolean };

const words = {
  mn: {
    now: "одоо", search: "Хайх… (/)", searchLabel: "Админд хайх", none: "Олдсонгүй.", screens: "Хэсгүүд", bell: "Мэдэгдэл", nothing: "Шинэ зүйл алга.", markRead: "Бүгдийг уншсан",
    kinds: { request: "Хүсэлт", customer: "Үйлчлүүлэгч", application: "Анкет", staff: "Ажилтан", aircraft: "Нисдэг тэрэг", destination: "Чиглэл" } as Record<Hit["kind"], string>,
    bellKinds: { new_request: "Шинэ хүсэлт", client_approved: "Үйлчлүүлэгч зөвшөөрсөн", client_declined: "Үйлчлүүлэгч татгалзсан", application: "Шинэ анкет", failed_message: "Илгээгдээгүй мэдэгдэл", shop_order: "Merch захиалга", inquiry: "Хамтран ажиллах санал" } as Record<BellItem["kind"], string>,
  },
  en: {
    now: "now", search: "Search… (/)", searchLabel: "Search the admin", none: "Nothing found.", screens: "Screens", bell: "Notifications", nothing: "Nothing new.", markRead: "Mark all as read",
    kinds: { request: "Request", customer: "Customer", application: "Application", staff: "Staff", aircraft: "Aircraft", destination: "Destination" } as Record<Hit["kind"], string>,
    bellKinds: { new_request: "New request", client_approved: "Client approved", client_declined: "Client declined", application: "New application", failed_message: "Message not delivered", shop_order: "Merch order", inquiry: "Work With Us enquiry" } as Record<BellItem["kind"], string>,
  },
};

const hitTarget = (hit: Hit): TopTarget =>
  hit.kind === "request" ? { tab: "quotes", requestId: hit.id }
    : hit.kind === "customer" ? { tab: "customers" }
      : hit.kind === "aircraft" ? { tab: "aircraft" }
        : hit.kind === "destination" ? { tab: "destinations" } : { tab: "hr" };
const bellTarget = (item: BellItem): TopTarget =>
  item.kind === "application" ? { tab: "hr" } : item.kind === "failed_message" ? { tab: "settings" }
    : item.kind === "shop_order" || item.kind === "inquiry" ? { tab: "inbox" } : { tab: "quotes", requestId: item.ref };

const SEEN_KEY = "ajet-admin-bell-seen";
const readSeen = (): string => { try { return localStorage.getItem(SEEN_KEY) ?? ""; } catch { return ""; } };
const writeSeen = (value: string) => { try { localStorage.setItem(SEEN_KEY, value); } catch { /* private window: the count just stays */ } };

/** The admin header's search box and notification bell. */
export default function AdminTopTools({ locale, screens, onOpen }: { locale: TextLocale; screens: { id: string; label: string }[]; onOpen: (target: TopTarget) => void }) {
  const w = words[locale];
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [bell, setBell] = useState<BellItem[]>([]);
  const [bellOpen, setBellOpen] = useState(false);
  /** The highlighted search result (arrow keys), announced to screen readers through aria-activedescendant. */
  const [active, setActive] = useState(-1);
  const [seen, setSeen] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);

  // Search as you type (after a short pause).
  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) return;
    let current = true;
    const timer = setTimeout(() => {
      fetch(`/api/admin/search?q=${encodeURIComponent(term)}`, { cache: "no-store" })
        .then((response) => response.json() as Promise<{ ok?: boolean; items?: Hit[] }>)
        .then((value) => { if (current) setHits(value.ok && value.items ? value.items : []); })
        .catch(() => { if (current) setHits([]); });
    }, 220);
    return () => { current = false; clearTimeout(timer); };
  }, [query]);

  // The bell: loaded now and every minute; what was seen last is remembered in this browser.
  useEffect(() => {
    let current = true;
    const load = () => fetch("/api/admin/bell", { cache: "no-store" })
      .then((response) => response.json() as Promise<{ ok?: boolean; items?: BellItem[] }>)
      .then((value) => { if (current && value.ok && value.items) { setBell(value.items); setSeen(readSeen()); } })
      .catch(() => {});
    void load();
    const timer = setInterval(() => void load(), 60_000);
    return () => { current = false; clearInterval(timer); };
  }, []);

  // "/" jumps to the search box; Escape and a click elsewhere close what is open.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && (event.target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName));
      if (event.key === "/" && !typing) { event.preventDefault(); input.current?.focus(); setSearchOpen(true); }
      if (event.key === "Escape") { setSearchOpen(false); setBellOpen(false); }
    };
    const onClick = (event: MouseEvent) => { if (box.current && !box.current.contains(event.target as Node)) { setSearchOpen(false); setBellOpen(false); } };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => { window.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onClick); };
  }, []);

  const term = query.trim().toLowerCase();
  const screenHits = term.length >= 1 ? screens.filter((screen) => screen.label.toLowerCase().includes(term)).slice(0, 5) : [];
  const shownHits = term.length >= 2 ? hits : [];
  // Something that has already been dealt with (a "new request" now in review or closed) is shown but not counted.
  const unread = bell.filter((item) => item.at > seen && !item.handled).length;
  const options = [
    ...screenHits.map((screen) => ({ key: `s-${screen.id}`, target: { tab: screen.id } as TopTarget })),
    ...shownHits.map((hit) => ({ key: `${hit.kind}-${hit.id}`, target: hitTarget(hit) })),
  ];
  const optionId = (index: number) => `admin-search-option-${index}`;
  const go = (target: TopTarget) => { setSearchOpen(false); setBellOpen(false); setQuery(""); setHits([]); setActive(-1); onOpen(target); };
  const when = (value: string) => formatShortMoment(value, locale);
  const markRead = () => { const latest = bell[0]?.at ?? new Date().toISOString(); writeSeen(latest); setSeen(latest); };

  return (
    <div className="admin-top-tools" ref={box}>
      <div className="admin-top-search">
        <input ref={input} type="search" value={query} placeholder={w.search} aria-label={w.searchLabel}
          role="combobox" aria-autocomplete="list" aria-expanded={searchOpen && term.length >= 1} aria-controls="admin-search-results"
          aria-activedescendant={active >= 0 && active < options.length ? optionId(active) : undefined}
          onFocus={() => setSearchOpen(true)} onChange={(event) => { setQuery(event.target.value); setSearchOpen(true); setActive(-1); }}
          onKeyDown={(event) => {
            // Arrow keys move through the results; Enter opens the highlighted one (or the first).
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              if (!options.length) return;
              event.preventDefault();
              setSearchOpen(true);
              setActive((current) => event.key === "ArrowDown" ? (current + 1) % options.length : (current <= 0 ? options.length - 1 : current - 1));
              return;
            }
            if (event.key !== "Enter") return;
            const chosen = options[active >= 0 ? active : 0];
            if (chosen) go(chosen.target);
          }} />
        {searchOpen && term.length >= 1 && (
          <div className="admin-top-panel" id="admin-search-results" role="listbox" aria-label={w.searchLabel}>
            {screenHits.length > 0 && <p className="admin-top-panel__group" role="presentation">{w.screens}</p>}
            {screenHits.map((screen, index) => <button key={`s-${screen.id}`} id={optionId(index)} type="button" role="option" tabIndex={-1} aria-selected={active === index} className={active === index ? "is-active" : undefined} onMouseDown={(event) => event.preventDefault()} onClick={() => go({ tab: screen.id })}><b>{screen.label}</b></button>)}
            {shownHits.map((hit, position) => {
              const index = screenHits.length + position;
              return (
                <button key={`${hit.kind}-${hit.id}`} id={optionId(index)} type="button" role="option" tabIndex={-1} aria-selected={active === index} className={active === index ? "is-active" : undefined} onMouseDown={(event) => event.preventDefault()} onClick={() => go(hitTarget(hit))}>
                  <span className="admin-top-panel__kind">{w.kinds[hit.kind]}{hit.status && ` · ${adminStatusText(locale, hit.status)}`}</span><b>{hit.title}</b>
                  {(hit.detail || hit.kind === "request") && <small>{[hit.kind === "request" ? hit.id : "", hit.detail].filter(Boolean).join(" · ")}</small>}
                </button>
              );
            })}
            {screenHits.length === 0 && shownHits.length === 0 && <p className="admin-top-panel__empty">{w.none}</p>}
          </div>
        )}
      </div>
      <div className="admin-top-bell">
        <button type="button" className="admin-top-bell__button" aria-label={`${w.bell}${unread ? ` (${unread})` : ""}`} aria-expanded={bellOpen} aria-controls="admin-bell-panel" onClick={() => setBellOpen((open) => !open)}>
          <AdminIcon name="notifications" />{unread > 0 && <span className="admin-top-bell__count">{unread > 9 ? "9+" : unread}</span>}
        </button>
        {bellOpen && (
          <div className="admin-top-panel admin-top-panel--bell" id="admin-bell-panel" role="region" aria-label={w.bell}>
            <div className="admin-top-panel__head"><strong>{w.bell}</strong>{unread > 0 && <button type="button" className="admin-link" onClick={markRead}>{w.markRead}</button>}</div>
            {bell.length === 0 ? <p className="admin-top-panel__empty">{w.nothing}</p> : bell.map((item) => (
              <button key={item.key} type="button" className={item.handled ? "is-handled" : item.at > seen ? "is-unread" : undefined} onClick={() => { markRead(); go(bellTarget(item)); }}>
                <span className="admin-top-panel__kind">{w.bellKinds[item.kind]}{item.handled && item.status && ` · ${w.now}: ${adminStatusText(locale, item.status)}`}</span><b>{item.title}</b><small>{when(item.at)}</small>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
