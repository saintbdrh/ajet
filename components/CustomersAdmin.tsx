"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/i18n";
import EmailComposer from "@/components/EmailComposer";
import CompaniesAdmin from "@/components/CompaniesAdmin";
import type { CompanySummary } from "@/lib/companies";
import { customerTags, type CustomerTag } from "@/lib/customer-keys";
import type { CustomerDetail, CustomerSummary } from "@/lib/customers";

// Customers: who has asked for a flight, how many times they have flown, and a place for staff notes.
// Owners and dispatchers only. Customers are created from requests; flights are counted from completed legs plus
// earlier flights entered here, since the system is new.

const words = {
  mn: {
    title: "Үйлчлүүлэгчид", intro: "Хүсэлт илгээсэн хүн, байгууллага бүр энд нэг бүртгэлтэй болно. Хэдэн удаа нисснийг баталгаажсан нислэгээс автоматаар тоолж, өмнөх нислэгийг гараар нэмж болно.",
    search: "Нэр, утас, и-мэйл, байгууллагаар хайх", add: "Үйлчлүүлэгч нэмэх", loading: "Ачаалж байна…", empty: "Үйлчлүүлэгч алга. Хүсэлт ирэхэд энд автоматаар бүртгэгдэнэ.",
    name: "Нэр", phone: "Утас", email: "И-мэйл", org: "Байгууллага", notes: "Тэмдэглэл (зөвхөн ажилтан харна)", save: "Хадгалах", saving: "Хадгалж байна…", cancel: "Болих", close: "Хаах",
    requests: "Хүсэлт", flights: "Нислэг", lastFlight: "Сүүлд нисэн", total: "Нийт нислэг", fromSystem: "Системд баталгаажсан", earlierSum: "Өмнө нь гараар нэмсэн",
    earlierTitle: "Өмнөх нислэгүүд (гараар)", earlierHelp: "Систем ашиглахаас өмнө нисэн нислэгийг энд нэмнэ.", date: "Огноо (заавал биш)", count: "Нислэгийн тоо", from: "Хаанаас", to: "Хаашаа", note: "Тайлбар", addFlight: "Нислэг нэмэх", remove: "Устгах",
    requestsTitle: "Хүсэлтүүд", legsTitle: "Баталгаажсан нислэгүүд", none: "алга", exportFile: "Бүх мэдээллийг татах", erase: "Мэдээллийг устгах",
    eraseConfirm: "Энэ үйлчлүүлэгчийн бүртгэл, тэмдэглэл, өмнөх нислэгийг устгаж, дууссан хүсэлтүүдээс нэр, утас, и-мэйлийг арилгана. Буцаах боломжгүй. Үргэлжлүүлэх үү?",
    erased: "Устгалаа.", openLeft: "Нээлттэй хүсэлтэд холбоо барих мэдээлэл хэвээр үлдсэн (хариулахад хэрэгтэй):", saved: "Хадгаллаа.", added: "Нэмлээ.", removedFlight: "Устгалаа.",
    km: "км", min: "мин", privacy: "Энэ мэдээллийг зөвхөн эзэмшигч, диспетчер харна.", ownerOnly: "Зөвхөн эзэмшигч устгана.",
    people: "Үйлчлүүлэгчид", companies: "Байгууллагууд", tagsLabel: "Шошго", allTags: "Бүгд", company: "Байгууллагын данс", noCompany: "— Байхгүй —",
    tags: { vip: "VIP", corporate: "Байгууллага", agency: "Аялал жуулчлалын агент", government: "Төрийн байгууллага" } as Record<CustomerTag, string>,
  },
  en: {
    title: "Customers", intro: "Everyone or every company that has asked for a flight gets one record here. How many times they have flown is counted from completed flights, and earlier flights can be added by hand.",
    search: "Search by name, phone, email or company", add: "Add a customer", loading: "Loading…", empty: "No customers yet. They appear here automatically when a request arrives.",
    name: "Name", phone: "Phone", email: "Email", org: "Company", notes: "Notes (staff only)", save: "Save", saving: "Saving…", cancel: "Cancel", close: "Close",
    requests: "Requests", flights: "Flights", lastFlight: "Last flew", total: "Flights in total", fromSystem: "Completed in the system", earlierSum: "Added by hand",
    earlierTitle: "Earlier flights (by hand)", earlierHelp: "Add flights from before the system was used.", date: "Date (optional)", count: "Number of flights", from: "From", to: "To", note: "Note", addFlight: "Add flights", remove: "Remove",
    requestsTitle: "Requests", legsTitle: "Completed flights", none: "none", exportFile: "Download everything stored", erase: "Erase this customer",
    eraseConfirm: "This deletes the customer record, notes and earlier flights, and removes the name, phone and email from their finished requests. It cannot be undone. Continue?",
    erased: "Erased.", openLeft: "Open requests keep their contact details (the team needs them to answer):", saved: "Saved.", added: "Added.", removedFlight: "Removed.",
    km: "km", min: "min", privacy: "Only owners and dispatchers can see this.", ownerOnly: "Only an owner can erase.",
    people: "Customers", companies: "Companies", tagsLabel: "Tags", allTags: "All", company: "Company account", noCompany: "— None —",
    tags: { vip: "VIP", corporate: "Corporate", agency: "Travel agency", government: "Government" } as Record<CustomerTag, string>,
  },
};

type Json = { ok?: boolean; error?: string };
async function call<T>(url: string, init?: RequestInit): Promise<T & Json> {
  const response = await fetch(url, { ...init, headers: { "content-type": "application/json", ...init?.headers } });
  const value = await response.json().catch(() => null) as (T & Json) | null;
  if (!response.ok || !value?.ok) throw new Error(value?.error ?? "Request failed.");
  return value;
}

type Draft = { fullName: string; phone: string; email: string; organization: string; notes: string; tags: CustomerTag[]; companyId: string | null };
const blank: Draft = { fullName: "", phone: "", email: "", organization: "", notes: "", tags: [], companyId: null };

export default function CustomersAdmin({ locale, role }: { locale: Locale; role: "owner" | "dispatcher" | "content_editor" | "hr" }) {
  const w = words[locale];
  const [items, setItems] = useState<CustomerSummary[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [detail, setDetail] = useState<CustomerDetail | null>(null);
  const [draft, setDraft] = useState<Draft>(blank);
  const [flight, setFlight] = useState({ flownOn: "", flights: "1", origin: "", destination: "", note: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [view, setView] = useState<"people" | "companies">("people");
  const [tag, setTag] = useState<CustomerTag | "">("");
  const [companies, setCompanies] = useState<CompanySummary[]>([]);

  // Companies for the picker on a customer's page (reloaded when switching back from the Companies view).
  useEffect(() => {
    if (view !== "people") return;
    let current = true;
    call<{ items: CompanySummary[] }>("/api/admin/companies").then((data) => { if (current) setCompanies(data.items); }).catch(() => {});
    return () => { current = false; };
  }, [view]);

  const loadList = useCallback(async (search: string, onlyTag: CustomerTag | "" = "") => {
    try {
      const data = await call<{ items: CustomerSummary[] }>(`/api/admin/customers?q=${encodeURIComponent(search)}&tag=${onlyTag}`);
      setItems(data.items); setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setLoading(false);
    }
  }, []);

  // The list follows the search box (after a short pause); state is set from the promise, not synchronously here.
  useEffect(() => {
    const timer = setTimeout(() => { void loadList(query, tag); }, query ? 250 : 0);
    return () => clearTimeout(timer);
  }, [query, tag, loadList]);

  async function open(id: string) {
    setError(""); setNotice(""); setCreating(false);
    try {
      const data = await call<{ customer: CustomerDetail }>(`/api/admin/customers/${id}`);
      setDetail(data.customer);
      const c = data.customer;
      setDraft({ fullName: c.fullName, phone: c.phone, email: c.email, organization: c.organization, notes: c.notes, tags: c.tags, companyId: c.companyId });
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); }
  }

  async function saveDetails(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      if (creating) {
        const made = await call<{ id: string }>("/api/admin/customers", { method: "POST", body: JSON.stringify(draft) });
        setCreating(false); await loadList(query, tag); await open(made.id);
      } else if (detail) {
        await call(`/api/admin/customers/${detail.id}`, { method: "PATCH", body: JSON.stringify(draft) });
        await loadList(query, tag); await open(detail.id);
      }
      setNotice(w.saved);
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); } finally { setBusy(false); }
  }

  async function addFlight(event: FormEvent) {
    event.preventDefault();
    if (!detail) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await call(`/api/admin/customers/${detail.id}/flights`, { method: "POST", body: JSON.stringify({ ...flight, flights: Number(flight.flights) }) });
      setFlight({ flownOn: "", flights: "1", origin: "", destination: "", note: "" });
      await loadList(query, tag); await open(detail.id); setNotice(w.added);
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); } finally { setBusy(false); }
  }

  async function removeFlight(flightId: string) {
    if (!detail) return;
    setBusy(true); setError("");
    try {
      await call(`/api/admin/customers/${detail.id}/flights?flightId=${flightId}`, { method: "DELETE" });
      await loadList(query, tag); await open(detail.id); setNotice(w.removedFlight);
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); } finally { setBusy(false); }
  }

  async function erase() {
    if (!detail || !window.confirm(w.eraseConfirm)) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await call<{ openRequests: string[] }>(`/api/admin/customers/${detail.id}?confirm=erase`, { method: "DELETE" });
      setDetail(null);
      setNotice(result.openRequests.length ? `${w.erased} ${w.openLeft} ${result.openRequests.join(", ")}` : w.erased);
      await loadList(query, tag);
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); } finally { setBusy(false); }
  }

  const day = (value: string | null) => value ? new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : "en-GB", { dateStyle: "medium", timeZone: "Asia/Ulaanbaatar" }).format(new Date(value)) : "—";
  const editing = creating || detail;

  return (
    <section className="admin-panel admin-users">
      <div className="admin-panel-heading"><div><h2>{w.title}</h2><p>{w.intro}</p><p><small>{w.privacy}</small></p></div></div>
      <div className="admin-subtabs" role="tablist">
        {(["people", "companies"] as const).map((value) => (
          <button key={value} type="button" role="tab" aria-selected={view === value} className={view === value ? "btn" : "admin-link"}
            onClick={() => { setView(value); setDetail(null); setCreating(false); setNotice(""); setError(""); }}>{w[value]}</button>
        ))}
      </div>
      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {notice && <p className="admin-alert success" role="status">{notice}</p>}

      {view === "companies" ? (
        <CompaniesAdmin locale={locale} role={role} onOpenCustomer={(id) => { setView("people"); void open(id); }} />
      ) : editing ? (
        <div className="admin-users-history">
          <form className="admin-form" onSubmit={saveDetails}>
            <label>{w.name}<input required maxLength={120} value={draft.fullName} onChange={(event) => setDraft({ ...draft, fullName: event.target.value })} /></label>
            <label>{w.phone}<input type="tel" inputMode="tel" maxLength={40} value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} placeholder="+976 9911 2233" /></label>
            <label>{w.email}<input type="email" maxLength={254} value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} /></label>
            <label>{w.org}<input maxLength={160} value={draft.organization} onChange={(event) => setDraft({ ...draft, organization: event.target.value })} /></label>
            <label>{w.company}
              <select value={draft.companyId ?? ""} onChange={(event) => setDraft({ ...draft, companyId: event.target.value || null })}>
                <option value="">{w.noCompany}</option>
                {companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}
              </select>
            </label>
            <fieldset className="admin-tag-picker">
              <legend>{w.tagsLabel}</legend>
              {customerTags.map((value) => (
                <label key={value} className="admin-tag-picker__option">
                  <input type="checkbox" checked={draft.tags.includes(value)}
                    onChange={(event) => setDraft({ ...draft, tags: event.target.checked ? [...draft.tags, value] : draft.tags.filter((item) => item !== value) })} />
                  {w.tags[value]}
                </label>
              ))}
            </fieldset>
            <label>{w.notes}<textarea rows={4} maxLength={4000} value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} /></label>
            <button className="btn" type="submit" disabled={busy}>{busy ? w.saving : w.save}</button>
            <button className="admin-link" type="button" onClick={() => { setDetail(null); setCreating(false); }}>{creating ? w.cancel : w.close}</button>
          </form>

          {detail && (
            <>
              <h3>{w.total}: {detail.flights}</h3>
              <ul>
                <li>{w.fromSystem}: {detail.systemFlights}</li>
                <li>{w.earlierSum}: {detail.manualFlights}</li>
                <li>{w.requests}: {detail.requests} · {w.lastFlight}: {day(detail.lastFlight)}</li>
              </ul>

              {detail.email && <EmailComposer kind="customer" id={detail.id} locale={locale} />}

              <h3>{w.earlierTitle}</h3>
              <p><small>{w.earlierHelp}</small></p>
              <form className="admin-form" onSubmit={addFlight}>
                <label>{w.date}<input type="date" max={new Date().toISOString().slice(0, 10)} value={flight.flownOn} onChange={(event) => setFlight({ ...flight, flownOn: event.target.value })} /></label>
                <label>{w.count}<input type="number" min={1} max={1000} step={1} required value={flight.flights} onChange={(event) => setFlight({ ...flight, flights: event.target.value })} /></label>
                <label>{w.from}<input maxLength={120} value={flight.origin} onChange={(event) => setFlight({ ...flight, origin: event.target.value })} /></label>
                <label>{w.to}<input maxLength={120} value={flight.destination} onChange={(event) => setFlight({ ...flight, destination: event.target.value })} /></label>
                <label>{w.note}<input maxLength={500} value={flight.note} onChange={(event) => setFlight({ ...flight, note: event.target.value })} /></label>
                <button className="btn" type="submit" disabled={busy}>{w.addFlight}</button>
              </form>
              {detail.earlier.length > 0 && (
                <div className="admin-table-wrap"><table className="admin-table"><tbody>{detail.earlier.map((row) => (
                  <tr key={row.id}>
                    <td data-label={w.date}>{row.flownOn ? day(row.flownOn) : "—"}</td>
                    <td data-label={w.count}>× {row.flights}</td>
                    <td data-label={w.from}>{[row.origin, row.destination].filter(Boolean).join(" → ") || "—"}{row.note && <small>{row.note}</small>}</td>
                    <td><button type="button" className="admin-link" disabled={busy} onClick={() => void removeFlight(row.id)}>{w.remove}</button></td>
                  </tr>
                ))}</tbody></table></div>
              )}

              <h3>{w.legsTitle}</h3>
              {detail.legs.length === 0 ? <p>{w.none}</p> : (
                <div className="admin-table-wrap"><table className="admin-table"><tbody>{detail.legs.map((leg) => (
                  <tr key={leg.id}>
                    <td data-label={w.date}>{day(leg.completedAt)}</td>
                    <td data-label={w.from}>{leg.origin} → {leg.destination}</td>
                    <td data-label={w.requests}>{leg.quoteId}{leg.km ? <small>{Math.round(leg.km)} {w.km}{leg.minutes ? ` · ${leg.minutes} ${w.min}` : ""}</small> : null}</td>
                  </tr>
                ))}</tbody></table></div>
              )}

              <h3>{w.requestsTitle}</h3>
              {detail.quotes.length === 0 ? <p>{w.none}</p> : (
                <div className="admin-table-wrap"><table className="admin-table"><tbody>{detail.quotes.map((quote) => (
                  <tr key={quote.id}>
                    <td data-label={w.requests}>{quote.id}<small>{day(quote.createdAt)}</small></td>
                    <td data-label={w.from}>{quote.origin} → {quote.destination}<small>{quote.flightDate}</small></td>
                    <td data-label="status"><span className="admin-state">{quote.status}</span></td>
                  </tr>
                ))}</tbody></table></div>
              )}

              <p>
                <a className="admin-link" href={`/api/admin/customers/${detail.id}?format=export`}>{w.exportFile}</a>
                {" · "}
                {role === "owner" ? <button type="button" className="admin-link" disabled={busy} onClick={() => void erase()}>{w.erase}</button> : <small>{w.ownerOnly}</small>}
              </p>
            </>
          )}
        </div>
      ) : (
        <>
          <input className="admin-search" type="search" placeholder={w.search} aria-label={w.search} value={query} onChange={(event) => setQuery(event.target.value)} />
          <button className="btn" type="button" onClick={() => { setCreating(true); setDetail(null); setDraft(blank); setNotice(""); }}>{w.add}</button>
          <div className="admin-filter-chips" role="group" aria-label={w.tagsLabel}>
            {(["", ...customerTags] as const).map((value) => (
              <button key={value || "all"} type="button" aria-pressed={tag === value} className={tag === value ? "is-active" : undefined} onClick={() => setTag(value)}>
                {value ? w.tags[value] : w.allTags}
              </button>
            ))}
          </div>
          {loading ? <div className="admin-empty">{w.loading}</div> : items.length === 0 ? <div className="admin-empty">{w.empty}</div> : (
            <div className="admin-table-wrap"><table className="admin-table">
              <thead><tr><th>{w.name}</th><th>{w.phone}</th><th>{w.requests}</th><th>{w.flights}</th><th>{w.lastFlight}</th></tr></thead>
              <tbody>{items.map((customer) => (
                <tr key={customer.id}>
                  <td data-label={w.name}><button type="button" className="admin-link" onClick={() => void open(customer.id)}><strong>{customer.fullName}</strong></button>
                    {(customer.companyName || customer.organization) && <small>{customer.companyName || customer.organization}</small>}
                    {customer.tags.length > 0 && <span className="admin-tag-list">{customer.tags.map((value) => <span key={value} className={`admin-tag admin-tag--${value}`}>{w.tags[value]}</span>)}</span>}</td>
                  <td data-label={w.phone}>{customer.phone || "—"}{customer.email && <small>{customer.email}</small>}</td>
                  <td data-label={w.requests}>{customer.requests}</td>
                  <td data-label={w.flights}><strong>{customer.flights}</strong>{customer.manualFlights > 0 && <small>{customer.systemFlights} + {customer.manualFlights}</small>}</td>
                  <td data-label={w.lastFlight}>{day(customer.lastFlight)}</td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
        </>
      )}
    </section>
  );
}
