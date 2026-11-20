"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/i18n";
import type { CompanySummary } from "@/lib/companies";
import type { CustomerSummary } from "@/lib/customers";

// Company accounts: a company groups the customers who fly for it (its contacts). Shown inside the Customers screen.

const words = {
  mn: {
    intro: "Байгууллагын нэрийн өмнөөс нисдэг үйлчлүүлэгчдийг нэг байгууллагад холбоно. Холбоо барих хүнийг үйлчлүүлэгчийн хуудаснаас байгууллагыг сонгож нэмнэ.",
    search: "Байгууллага хайх", add: "Байгууллага нэмэх", loading: "Ачаалж байна…", empty: "Байгууллага алга.",
    name: "Нэр", register: "Регистрийн дугаар", phone: "Утас", email: "И-мэйл", address: "Хаяг", notes: "Тэмдэглэл (зөвхөн ажилтан харна)",
    save: "Хадгалах", saving: "Хадгалж байна…", cancel: "Болих", close: "Хаах", saved: "Хадгаллаа.",
    contacts: "Холбоо барих хүмүүс", requests: "Хүсэлт", lastRequest: "Сүүлийн хүсэлт", flights: "Нислэг", noContacts: "Холбоо барих хүн алга. Үйлчлүүлэгчийн хуудаснаас энэ байгууллагыг сонгоно уу.",
    remove: "Байгууллагыг устгах", removeConfirm: "Байгууллагыг устгах уу? Холбоо барих хүмүүс, тэдний хүсэлт хэвээр үлдэнэ, зөвхөн холбоос арилна.", removed: "Устгалаа.", ownerOnly: "Зөвхөн эзэмшигч устгана.",
  },
  en: {
    intro: "Group the customers who fly for a company under one account. Add a contact by choosing the company on the customer's page.",
    search: "Search companies", add: "Add a company", loading: "Loading…", empty: "No companies yet.",
    name: "Name", register: "Registration number", phone: "Phone", email: "Email", address: "Address", notes: "Notes (staff only)",
    save: "Save", saving: "Saving…", cancel: "Cancel", close: "Close", saved: "Saved.",
    contacts: "Contacts", requests: "Requests", lastRequest: "Last request", flights: "Flights", noContacts: "No contacts yet. Choose this company on a customer's page.",
    remove: "Delete company", removeConfirm: "Delete this company? Its contacts and their requests stay; only the link is removed.", removed: "Deleted.", ownerOnly: "Only an owner can delete.",
  },
};

type Json = { ok?: boolean; error?: string };
async function call<T>(url: string, init?: RequestInit): Promise<T & Json> {
  const response = await fetch(url, { ...init, headers: { "content-type": "application/json", ...init?.headers } });
  const value = await response.json().catch(() => null) as (T & Json) | null;
  if (!response.ok || !value?.ok) throw new Error(value?.error ?? "Request failed.");
  return value;
}

type Draft = { name: string; registerNumber: string; phone: string; email: string; address: string; notes: string };
const blank: Draft = { name: "", registerNumber: "", phone: "", email: "", address: "", notes: "" };

export default function CompaniesAdmin({ locale, role, onOpenCustomer }: { locale: Locale; role: string; onOpenCustomer: (id: string) => void }) {
  const w = words[locale];
  const [items, setItems] = useState<CompanySummary[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [contacts, setContacts] = useState<CustomerSummary[]>([]);
  const [draft, setDraft] = useState<Draft>(blank);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async (search: string) => {
    try {
      const data = await call<{ items: CompanySummary[] }>(`/api/admin/companies?q=${encodeURIComponent(search)}`);
      setItems(data.items); setError("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => { void load(query); }, query ? 250 : 0);
    return () => clearTimeout(timer);
  }, [query, load]);

  async function open(id: string) {
    setError(""); setNotice(""); setCreating(false);
    try {
      const data = await call<{ company: CompanySummary; contacts: CustomerSummary[] }>(`/api/admin/companies/${id}`);
      const c = data.company;
      setDraft({ name: c.name, registerNumber: c.registerNumber, phone: c.phone, email: c.email, address: c.address, notes: c.notes });
      setContacts(data.contacts); setOpenId(id);
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      if (creating) {
        const made = await call<{ id: string }>("/api/admin/companies", { method: "POST", body: JSON.stringify(draft) });
        await load(query); await open(made.id);
      } else if (openId) {
        await call(`/api/admin/companies/${openId}`, { method: "PATCH", body: JSON.stringify(draft) });
        await load(query); await open(openId);
      }
      setNotice(w.saved);
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); } finally { setBusy(false); }
  }

  async function remove() {
    if (!openId || !window.confirm(w.removeConfirm)) return;
    setBusy(true); setError("");
    try {
      await call(`/api/admin/companies/${openId}`, { method: "DELETE" });
      setOpenId(null); setNotice(w.removed); await load(query);
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); } finally { setBusy(false); }
  }

  const day = (value: string | null) => value ? new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : "en-GB", { dateStyle: "medium", timeZone: "Asia/Ulaanbaatar" }).format(new Date(value)) : "—";
  const field = (key: keyof Draft, label: string, props: Record<string, unknown> = {}) => (
    <label>{label}<input value={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} {...props} /></label>
  );

  return (
    <div className="admin-companies">
      <p><small>{w.intro}</small></p>
      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {notice && <p className="admin-alert success" role="status">{notice}</p>}
      {creating || openId ? (
        <div className="admin-users-history">
          <form className="admin-form" onSubmit={save}>
            {field("name", w.name, { required: true, maxLength: 160 })}
            {field("registerNumber", w.register, { maxLength: 40 })}
            {field("phone", w.phone, { type: "tel", maxLength: 40 })}
            {field("email", w.email, { type: "email", maxLength: 254 })}
            {field("address", w.address, { maxLength: 400 })}
            <label>{w.notes}<textarea rows={3} maxLength={4000} value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} /></label>
            <button className="btn" type="submit" disabled={busy}>{busy ? w.saving : w.save}</button>
            <button className="admin-link" type="button" onClick={() => { setOpenId(null); setCreating(false); }}>{creating ? w.cancel : w.close}</button>
          </form>
          {openId && (
            <>
              <h3>{w.contacts}</h3>
              {contacts.length === 0 ? <p>{w.noContacts}</p> : (
                <div className="admin-table-wrap"><table className="admin-table">
                  <thead><tr><th>{w.name}</th><th>{w.phone}</th><th>{w.requests}</th><th>{w.flights}</th></tr></thead>
                  <tbody>{contacts.map((person) => (
                    <tr key={person.id}>
                      <td data-label={w.name}><button type="button" className="admin-link" onClick={() => onOpenCustomer(person.id)}><strong>{person.fullName}</strong></button></td>
                      <td data-label={w.phone}>{person.phone || "—"}{person.email && <small>{person.email}</small>}</td>
                      <td data-label={w.requests}>{person.requests}</td>
                      <td data-label={w.flights}>{person.flights}</td>
                    </tr>
                  ))}</tbody>
                </table></div>
              )}
              <p>{role === "owner" ? <button type="button" className="admin-link" disabled={busy} onClick={() => void remove()}>{w.remove}</button> : <small>{w.ownerOnly}</small>}</p>
            </>
          )}
        </div>
      ) : (
        <>
          <input className="admin-search" type="search" placeholder={w.search} aria-label={w.search} value={query} onChange={(event) => setQuery(event.target.value)} />
          <button className="btn" type="button" onClick={() => { setCreating(true); setOpenId(null); setDraft(blank); setNotice(""); }}>{w.add}</button>
          {loading ? <div className="admin-empty">{w.loading}</div> : items.length === 0 ? <div className="admin-empty">{w.empty}</div> : (
            <div className="admin-table-wrap"><table className="admin-table">
              <thead><tr><th>{w.name}</th><th>{w.contacts}</th><th>{w.requests}</th><th>{w.lastRequest}</th></tr></thead>
              <tbody>{items.map((company) => (
                <tr key={company.id}>
                  <td data-label={w.name}><button type="button" className="admin-link" onClick={() => void open(company.id)}><strong>{company.name}</strong></button>{company.registerNumber && <small>{company.registerNumber}</small>}</td>
                  <td data-label={w.contacts}>{company.contacts}</td>
                  <td data-label={w.requests}>{company.requests}</td>
                  <td data-label={w.lastRequest}>{day(company.lastRequest)}</td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
        </>
      )}
    </div>
  );
}
