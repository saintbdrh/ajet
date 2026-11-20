"use client";

import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";

export type TopTarget = { tab: string; requestId?: string };
type Hit = { kind: "request" | "customer" | "application" | "staff" | "aircraft" | "destination"; id: string; title: string; detail: string };
type BellItem = { key: string; kind: "new_request" | "client_approved" | "client_declined" | "application" | "failed_message"; at: string; title: string; ref: string };

const words = {
  mn: {
    search: "Хайх… (/)", searchLabel: "Админд хайх", none: "Олдсонгүй.", screens: "Хэсгүүд", bell: "Мэдэгдэл", nothing: "Шинэ зүйл алга.", markRead: "Бүгдийг уншсан",
    kinds: { request: "Хүсэлт", customer: "Үйлчлүүлэгч", application: "Анкет", staff: "Ажилтан", aircraft: "Нисдэг тэрэг", destination: "Чиглэл" } as Record<Hit["kind"], string>,
    bellKinds: { new_request: "Шинэ хүсэлт", client_approved: "Үйлчлүүлэгч зөвшөөрсөн", client_declined: "Үйлчлүүлэгч татгалзсан", application: "Шинэ анкет", failed_message: "Илгээгдээгүй мэдэгдэл" } as Record<BellItem["kind"], string>,
  },
  en: {
    search: "Search… (/)", searchLabel: "Search the admin", none: "Nothing found.", screens: "Screens", bell: "Notifications", nothing: "Nothing new.", markRead: "Mark all as read",
    kinds: { request: "Request", customer: "Customer", application: "Application", staff: "Staff", aircraft: "Aircraft", destination: "Destination" } as Record<Hit["kind"], string>,
    bellKinds: { new_request: "New request", client_approved: "Client approved", client_declined: "Client declined", application: "New application", failed_message: "Message not delivered" } as Record<BellItem["kind"], string>,
  },
};

const hitTarget = (hit: Hit): TopTarget =>
  hit.kind === "request" ? { tab: "quotes", requestId: hit.id }
    : hit.kind === "customer" ? { tab: "customers" }
      : hit.kind === "aircraft" ? { tab: "aircraft" }
        : hit.kind === "destination" ? { tab: "destinations" } : { tab: "hr" };
const bellTarget = (item: BellItem): TopTarget =>
  item.kind === "application" ? { tab: "hr" } : item.kind === "failed_message" ? { tab: "settings" } : { tab: "quotes", requestId: item.ref };

const SEEN_KEY = "ajet-admin-bell-seen";
const readSeen = (): string => { try { return localStorage.getItem(SEEN_KEY) ?? ""; } catch { return ""; } };
const writeSeen = (value: string) => { try { localStorage.setItem(SEEN_KEY, value); } catch { /* private window: the count just stays */ } };

/** The admin header's search box and notification bell. */
export default function AdminTopTools({ locale, screens, onOpen }: { locale: Locale; screens: { id: string; label: string }[]; onOpen: (target: TopTarget) => void }) {
  const w = words[locale];
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [bell, setBell] = useState<BellItem[]>([]);
  const [bellOpen, setBellOpen] = useState(false);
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
  const unread = bell.filter((item) => item.at > seen).length;
  const go = (target: TopTarget) => { setSearchOpen(false); setBellOpen(false); setQuery(""); setHits([]); onOpen(target); };
  const when = (value: string) => new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : "en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ulaanbaatar" }).format(new Date(value));
  const markRead = () => { const latest = bell[0]?.at ?? new Date().toISOString(); writeSeen(latest); setSeen(latest); };

  return (
    <div className="admin-top-tools" ref={box}>
      <div className="admin-top-search">
        <input ref={input} type="search" value={query} placeholder={w.search} aria-label={w.searchLabel}
          onFocus={() => setSearchOpen(true)} onChange={(event) => { setQuery(event.target.value); setSearchOpen(true); }}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            const first = shownHits[0] ? hitTarget(shownHits[0]) : screenHits[0] ? { tab: screenHits[0].id } : null;
            if (first) go(first);
          }} />
        {searchOpen && term.length >= 1 && (
          <div className="admin-top-panel" role="listbox" aria-label={w.searchLabel}>
            {screenHits.length > 0 && <p className="admin-top-panel__group">{w.screens}</p>}
            {screenHits.map((screen) => <button key={`s-${screen.id}`} type="button" role="option" aria-selected="false" onClick={() => go({ tab: screen.id })}><b>{screen.label}</b></button>)}
            {shownHits.map((hit) => (
              <button key={`${hit.kind}-${hit.id}`} type="button" role="option" aria-selected="false" onClick={() => go(hitTarget(hit))}>
                <span className="admin-top-panel__kind">{w.kinds[hit.kind]}</span><b>{hit.title}</b>{hit.detail && <small>{hit.detail}</small>}
              </button>
            ))}
            {screenHits.length === 0 && shownHits.length === 0 && <p className="admin-top-panel__empty">{w.none}</p>}
          </div>
        )}
      </div>
      <div className="admin-top-bell">
        <button type="button" className="admin-top-bell__button" aria-label={`${w.bell}${unread ? ` (${unread})` : ""}`} aria-expanded={bellOpen} onClick={() => setBellOpen((open) => !open)}>
          🔔{unread > 0 && <span className="admin-top-bell__count">{unread > 9 ? "9+" : unread}</span>}
        </button>
        {bellOpen && (
          <div className="admin-top-panel admin-top-panel--bell" role="dialog" aria-label={w.bell}>
            <div className="admin-top-panel__head"><strong>{w.bell}</strong>{unread > 0 && <button type="button" className="admin-link" onClick={markRead}>{w.markRead}</button>}</div>
            {bell.length === 0 ? <p className="admin-top-panel__empty">{w.nothing}</p> : bell.map((item) => (
              <button key={item.key} type="button" className={item.at > seen ? "is-unread" : undefined} onClick={() => { markRead(); go(bellTarget(item)); }}>
                <span className="admin-top-panel__kind">{w.bellKinds[item.kind]}</span><b>{item.title}</b><small>{when(item.at)}</small>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
