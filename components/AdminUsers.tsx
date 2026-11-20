"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/i18n";

type Role = "owner" | "dispatcher" | "content_editor" | "hr";
type Account = { email: string; role: Role; extraRoles: Role[]; active: boolean; source: "settings" | "admin"; updatedBy: string | null; updatedAt: string | null; name: string; phone: string; locale: Locale };
type Event = { email: string; action: string; role: Role; extra_roles?: Role[]; actor: string; created_at: string };
type Draft = { name: string; email: string; phone: string; role: Role; extraRoles: Role[]; locale: Locale; welcome: boolean };

const blank = (role: Role, locale: Locale): Draft => ({ name: "", email: "", phone: "", role, extraRoles: [], locale, welcome: true });
/** Roles that can be added on top of a main role (never owner; an owner already has everything). */
const extraChoices: Role[] = ["dispatcher", "content_editor", "hr"];
const extrasFor = (role: Role) => role === "owner" ? [] : extraChoices.filter((extra) => extra !== role);

const words = {
  mn: {
    title: "Хэрэглэгчид", intro: "Админд хэн, ямар эрхээр нэвтрэхийг энд удирдана. Шинэ хүнийг нэмээд, тухайн хүнд тавтай морилох имэйл илгээж болно.",
    name: "Нэр", email: "Имэйл", phone: "Утас", language: "Хэл", role: "Эрх", status: "Төлөв",
    add: "Хэрэглэгч нэмэх", edit: "Мэдээлэл засах", editing: "Мэдээллийг засаж байна", cancel: "Болих", saveDetails: "Хадгалах",
    saving: "Хадгалж байна…", welcome: "Тавтай морилох имэйл илгээх (тухайн хүний хэлээр)",
    active: "Идэвхтэй", inactive: "Идэвхгүй", deactivate: "Идэвхгүй болгох", reactivate: "Идэвхжүүлэх",
    settings: "Серверийн тохиргоо", settingsHelp: "Эрхийг серверийн тохиргоонд заасан тул зөвхөн тэнд өөрчилнө.", you: "Та",
    loading: "Ачаалж байна…", history: "Сүүлийн өөрчлөлтүүд", saved: "Хадгаллаа.", noName: "нэргүй",
    welcomeSent: "Тавтай морилох имэйл илгээлээ.", welcomeFailed: "Хэрэглэгчийг нэмлээ, гэхдээ имэйл илгээж чадсангүй. Имэйл тохиргоог шалгана уу.",
    access: (email: string) => `Сануулга: ${email} хаягийг Cloudflare Access-д бас зөвшөөрөх ёстой, тэгэхгүй бол тэр хүн нэвтэрч чадахгүй.`,
    phoneHelp: "8 оронтой дугаар", optional: "заавал биш",
    roleHelp: { owner: "Бүх зүйл, хэрэглэгч нэмэх", dispatcher: "Хүсэлт, үйлчлүүлэгчид", content_editor: "Вэбийн текст, зураг, үнэ", hr: "Ажлын байр, анкет, ажилтнууд" } as Record<Role, string>,
    roles: { owner: "Эзэмшигч", dispatcher: "Диспетчер", content_editor: "Контент засварлагч", hr: "Хүний нөөц" } as Record<Role, string>,
    also: "Мөн хийж болно", alsoHelp: "Үндсэн эрх дээр нэмэх эрх (жишээ нь диспетчер + контент засварлагч).",
    actions: { added: "нэмсэн", role_changed: "эрх өөрчилсөн", deactivated: "идэвхгүй болгосон", reactivated: "идэвхжүүлсэн" } as Record<string, string>,
    languages: { mn: "Монгол", en: "English" } as Record<Locale, string>,
  },
  en: {
    title: "Users", intro: "Choose who can use the admin and with which role. After adding someone you can send them a welcome email.",
    name: "Name", email: "Email", phone: "Phone", language: "Language", role: "Role", status: "Status",
    add: "Add a user", edit: "Edit details", editing: "Editing details", cancel: "Cancel", saveDetails: "Save",
    saving: "Saving…", welcome: "Send a welcome email (in their language)",
    active: "Active", inactive: "Inactive", deactivate: "Deactivate", reactivate: "Reactivate",
    settings: "Server settings", settingsHelp: "The role is set in the server settings; change it there.", you: "You",
    loading: "Loading…", history: "Recent changes", saved: "Saved.", noName: "no name",
    welcomeSent: "Welcome email sent.", welcomeFailed: "The user was added, but the email could not be sent. Check the email settings.",
    access: (email: string) => `Reminder: also allow ${email} in Cloudflare Access, otherwise this person cannot sign in.`,
    phoneHelp: "8-digit number", optional: "optional",
    roleHelp: { owner: "Everything, and adding users", dispatcher: "Requests and customers", content_editor: "Website text, photos, prices", hr: "Jobs, applications, staff" } as Record<Role, string>,
    roles: { owner: "Owner", dispatcher: "Dispatcher", content_editor: "Content editor", hr: "Human resources" } as Record<Role, string>,
    also: "Also allowed", alsoHelp: "Roles added on top of the main one (for example dispatcher + content editor).",
    actions: { added: "added", role_changed: "changed the role of", deactivated: "deactivated", reactivated: "reactivated" } as Record<string, string>,
    languages: { mn: "Монгол", en: "English" } as Record<Locale, string>,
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
  const [draft, setDraft] = useState<Draft>(blank("content_editor", locale));
  /** The email of the person whose details are being edited; empty when adding someone new. */
  const [editing, setEditing] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reminder, setReminder] = useState("");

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

  async function save(change: { email: string; role: Role; active: boolean; extraRoles?: Role[]; profile?: { name: string; phone: string; locale: Locale }; welcome?: boolean }) {
    setBusy(true); setError(""); setNotice(""); setReminder("");
    try {
      const result = await call<{ action: string | null; welcome?: "sent" | "failed" | "skipped" }>({ method: "PUT", body: JSON.stringify(change) });
      setNotice(result.welcome === "sent" ? `${w.saved} ${w.welcomeSent}` : result.welcome === "failed" ? w.welcomeFailed : w.saved);
      if (result.action === "added") setReminder(w.access(change.email));
      await load();
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const profile = { name: draft.name, phone: draft.phone, locale: draft.locale };
    if (editing) {
      const account = accounts.find((item) => item.email === editing);
      if (account && await save({ email: account.email, role: account.role, active: account.active, profile })) { setEditing(""); setDraft(blank(draft.role, locale)); }
      return;
    }
    if (await save({ email: draft.email, role: draft.role, active: true, extraRoles: draft.extraRoles.filter((extra) => extrasFor(draft.role).includes(extra)), profile, welcome: draft.welcome })) setDraft(blank(draft.role, locale));
  }

  function startEdit(account: Account) {
    setEditing(account.email); setNotice(""); setError(""); setReminder("");
    setDraft({ name: account.name, email: account.email, phone: account.phone, role: account.role, extraRoles: account.extraRoles, locale: account.locale, welcome: false });
  }
  function cancelEdit() { setEditing(""); setDraft(blank(draft.role, locale)); }

  const date = (value: string) => new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : "en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ulaanbaatar" }).format(new Date(value));

  return (
    <section className="admin-panel admin-users">
      <div className="admin-panel-heading"><div><h2>{w.title}</h2><p>{w.intro}</p></div></div>
      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {notice && <p className="admin-alert success" role="status">{notice}</p>}
      {reminder && <p className="admin-alert" role="status">{reminder}</p>}

      <form className="admin-form admin-users-add" onSubmit={submit}>
        {editing && <p className="admin-form-title"><strong>{w.editing}</strong>: {editing}</p>}
        <label>{w.name}<input required maxLength={120} autoComplete="off" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></label>
        {!editing && <label>{w.email}<input type="email" required maxLength={254} autoComplete="off" value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} /></label>}
        <label>{w.phone} <small>({w.optional}, {w.phoneHelp})</small><input type="tel" inputMode="tel" maxLength={40} autoComplete="off" value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} /></label>
        <label>{w.language}<select value={draft.locale} onChange={(event) => setDraft({ ...draft, locale: event.target.value as Locale })}>
          {(["mn", "en"] as Locale[]).map((value) => <option key={value} value={value}>{w.languages[value]}</option>)}
        </select></label>
        {!editing && <label>{w.role}<select value={draft.role} onChange={(event) => setDraft({ ...draft, role: event.target.value as Role })}>
          {(Object.keys(w.roles) as Role[]).map((role) => <option key={role} value={role}>{w.roles[role]} — {w.roleHelp[role]}</option>)}
        </select></label>}
        {!editing && extrasFor(draft.role).length > 0 && (
          <fieldset className="admin-tag-picker">
            <legend>{w.also} <small>{w.alsoHelp}</small></legend>
            {extrasFor(draft.role).map((extra) => (
              <label key={extra} className="admin-tag-picker__option">
                <input type="checkbox" checked={draft.extraRoles.includes(extra)}
                  onChange={(event) => setDraft({ ...draft, extraRoles: event.target.checked ? [...draft.extraRoles, extra] : draft.extraRoles.filter((item) => item !== extra) })} />
                {w.roles[extra]}
              </label>
            ))}
          </fieldset>
        )}
        {!editing && <label className="check"><input type="checkbox" checked={draft.welcome} onChange={(event) => setDraft({ ...draft, welcome: event.target.checked })} /> {w.welcome}</label>}
        <div className="admin-form-actions">
          <button className="btn" type="submit" disabled={busy}>{busy ? w.saving : editing ? w.saveDetails : w.add}</button>
          {editing && <button type="button" className="admin-link" onClick={cancelEdit}>{w.cancel}</button>}
        </div>
      </form>

      {loading ? <div className="admin-empty">{w.loading}</div> : (
        <div className="admin-table-wrap"><table className="admin-table">
          <thead><tr><th>{w.name}</th><th>{w.phone}</th><th>{w.role}</th><th>{w.status}</th><th /></tr></thead>
          <tbody>{accounts.map((account) => {
            const locked = account.source === "settings" || account.email === me;
            return (
              <tr key={account.email}>
                <td data-label={w.name}><strong>{account.name || w.noName}</strong>{account.email === me && <small> · {w.you}</small>}
                  <small>{account.email} · {w.languages[account.locale]}</small>
                  {account.source === "settings" ? <small>{w.settings}</small> : account.updatedAt && <small>{account.updatedBy} · {date(account.updatedAt)}</small>}</td>
                <td data-label={w.phone}>{account.phone || "—"}</td>
                <td data-label={w.role}>{locked ? <>{w.roles[account.role]}{account.extraRoles.length > 0 && <small>+ {account.extraRoles.map((extra) => w.roles[extra]).join(", ")}</small>}</> : (
                  <select aria-label={`${w.role}: ${account.email}`} value={account.role} disabled={busy || !account.active}
                    onChange={(event) => void save({ email: account.email, role: event.target.value as Role, active: account.active })}>
                    {(Object.keys(w.roles) as Role[]).map((role) => <option key={role} value={role}>{w.roles[role]}</option>)}
                  </select>
                )}
                {!locked && extrasFor(account.role).length > 0 && (
                  <span className="admin-users-extras" role="group" aria-label={`${w.also}: ${account.email}`}>
                    <small>{w.also}:</small>
                    {extrasFor(account.role).map((extra) => (
                      <label key={extra} className="admin-tag-picker__option">
                        <input type="checkbox" checked={account.extraRoles.includes(extra)} disabled={busy || !account.active}
                          onChange={(event) => void save({ email: account.email, role: account.role, active: account.active,
                            extraRoles: event.target.checked ? [...account.extraRoles, extra] : account.extraRoles.filter((item) => item !== extra) })} />
                        {w.roles[extra]}
                      </label>
                    ))}
                  </span>
                )}
                {account.source === "settings" && <small>{w.settingsHelp}</small>}</td>
                <td data-label={w.status}><span className="admin-state">{account.active ? w.active : w.inactive}</span></td>
                <td>
                  <button type="button" className="admin-link" disabled={busy} onClick={() => startEdit(account)}>{w.edit}</button>
                  {account.source !== "settings" && account.email !== me && (
                    <button type="button" className="admin-link" disabled={busy} onClick={() => void save({ email: account.email, role: account.role, active: !account.active })}>
                      {account.active ? w.deactivate : w.reactivate}
                    </button>
                  )}
                </td>
              </tr>
            );
          })}</tbody>
        </table></div>
      )}

      {events.length > 0 && <div className="admin-users-history">
        <h3>{w.history}</h3>
        <ul>{events.map((event, index) => <li key={index}><small>{date(event.created_at)}</small> {event.actor} {w.actions[event.action] ?? event.action} <strong>{event.email}</strong> ({[event.role, ...(event.extra_roles ?? [])].map((value) => w.roles[value] ?? value).join(" + ")})</li>)}</ul>
      </div>}
    </section>
  );
}
