"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/i18n";

type Role = "owner" | "dispatcher" | "content_editor";
type Account = { email: string; role: Role; active: boolean; source: "settings" | "admin"; updatedBy: string | null; updatedAt: string | null };
type Event = { email: string; action: string; role: Role; actor: string; created_at: string };

const words = {
  mn: {
    title: "Хэрэглэгчид", intro: "Админд хэн, ямар эрхээр нэвтрэхийг энд удирдана. Нэвтрэх эрхийг Cloudflare Access өгдөг тул шинэ хүнийг тэнд бас зөвшөөрнө үү.",
    email: "Имэйл", role: "Эрх", status: "Төлөв", add: "Хэрэглэгч нэмэх", saving: "Хадгалж байна…",
    active: "Идэвхтэй", inactive: "Идэвхгүй", deactivate: "Идэвхгүй болгох", reactivate: "Идэвхжүүлэх",
    settings: "Серверийн тохиргоо", settingsHelp: "Серверийн тохиргоонд заасан тул зөвхөн тэнд өөрчилнө.", you: "Та",
    loading: "Ачаалж байна…", history: "Сүүлийн өөрчлөлтүүд", saved: "Хадгаллаа.",
    roles: { owner: "Эзэмшигч", dispatcher: "Диспетчер", content_editor: "Контент засварлагч" } as Record<Role, string>,
    actions: { added: "нэмсэн", role_changed: "эрх өөрчилсөн", deactivated: "идэвхгүй болгосон", reactivated: "идэвхжүүлсэн" } as Record<string, string>,
  },
  en: {
    title: "Users", intro: "Choose who can use the admin and with which role. Cloudflare Access decides who can sign in at all, so allow new people there too.",
    email: "Email", role: "Role", status: "Status", add: "Add a user", saving: "Saving…",
    active: "Active", inactive: "Inactive", deactivate: "Deactivate", reactivate: "Reactivate",
    settings: "Server settings", settingsHelp: "Set in the server settings; change it there.", you: "You",
    loading: "Loading…", history: "Recent changes", saved: "Saved.",
    roles: { owner: "Owner", dispatcher: "Dispatcher", content_editor: "Content editor" } as Record<Role, string>,
    actions: { added: "added", role_changed: "changed the role of", deactivated: "deactivated", reactivated: "reactivated" } as Record<string, string>,
  },
};

async function call<T>(init?: RequestInit): Promise<T> {
  const response = await fetch("/api/admin/users", { ...init, headers: { "content-type": "application/json", ...init?.headers } });
  const value = await response.json().catch(() => null) as ({ ok?: boolean; error?: string } & T) | null;
  if (!response.ok || !value?.ok) throw new Error(value?.error ?? "Request failed.");
  return value;
}

export default function AdminUsers({ locale }: { locale: Locale }) {
  const w = words[locale];
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [me, setMe] = useState("");
  const [draft, setDraft] = useState<{ email: string; role: Role }>({ email: "", role: "content_editor" });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    try {
      const data = await call<{ items: Account[]; events: Event[]; me: string }>();
      setAccounts(data.items); setEvents(data.events); setMe(data.me);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { void load(); }, []);

  async function save(change: { email: string; role: Role; active: boolean }) {
    setBusy(true); setError(""); setNotice("");
    try {
      await call({ method: "PUT", body: JSON.stringify(change) });
      setNotice(w.saved);
      await load();
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function add(event: FormEvent) {
    event.preventDefault();
    if (await save({ ...draft, active: true })) setDraft({ email: "", role: draft.role });
  }

  const date = (value: string) => new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : "en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ulaanbaatar" }).format(new Date(value));

  return (
    <section className="admin-panel admin-users">
      <div className="admin-panel-heading"><div><h2>{w.title}</h2><p>{w.intro}</p></div></div>
      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {notice && <p className="admin-alert success" role="status">{notice}</p>}

      <form className="admin-form admin-users-add" onSubmit={add}>
        <label>{w.email}<input type="email" required maxLength={254} autoComplete="off" value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} /></label>
        <label>{w.role}<select value={draft.role} onChange={(event) => setDraft({ ...draft, role: event.target.value as Role })}>
          {(Object.keys(w.roles) as Role[]).map((role) => <option key={role} value={role}>{w.roles[role]}</option>)}
        </select></label>
        <button className="btn" type="submit" disabled={busy}>{busy ? w.saving : w.add}</button>
      </form>

      {loading ? <div className="admin-empty">{w.loading}</div> : (
        <div className="admin-table-wrap"><table className="admin-table">
          <thead><tr><th>{w.email}</th><th>{w.role}</th><th>{w.status}</th><th /></tr></thead>
          <tbody>{accounts.map((account) => {
            const locked = account.source === "settings" || account.email === me;
            return (
              <tr key={account.email}>
                <td data-label={w.email}><strong>{account.email}</strong>{account.email === me && <small> · {w.you}</small>}
                  {account.source === "settings" ? <small>{w.settings}</small> : account.updatedAt && <small>{account.updatedBy} · {date(account.updatedAt)}</small>}</td>
                <td data-label={w.role}>{locked ? w.roles[account.role] : (
                  <select aria-label={`${w.role}: ${account.email}`} value={account.role} disabled={busy || !account.active}
                    onChange={(event) => void save({ email: account.email, role: event.target.value as Role, active: account.active })}>
                    {(Object.keys(w.roles) as Role[]).map((role) => <option key={role} value={role}>{w.roles[role]}</option>)}
                  </select>
                )}</td>
                <td data-label={w.status}><span className="admin-state">{account.active ? w.active : w.inactive}</span></td>
                <td>{account.source === "settings" ? <small>{w.settingsHelp}</small> : account.email === me ? null : (
                  <button type="button" className="admin-link" disabled={busy} onClick={() => void save({ email: account.email, role: account.role, active: !account.active })}>
                    {account.active ? w.deactivate : w.reactivate}
                  </button>
                )}</td>
              </tr>
            );
          })}</tbody>
        </table></div>
      )}

      {events.length > 0 && <div className="admin-users-history">
        <h3>{w.history}</h3>
        <ul>{events.map((event, index) => <li key={index}><small>{date(event.created_at)}</small> {event.actor} {w.actions[event.action] ?? event.action} <strong>{event.email}</strong> ({w.roles[event.role]})</li>)}</ul>
      </div>}
    </section>
  );
}
