"use client";

import { useEffect, useState, type FormEvent } from "react";
import { formatShortMoment } from "@/lib/format";
import type { TextLocale } from "@/lib/i18n";
import {
  INQUIRY_STATUSES, ORDER_STATUSES, STAFF_NOTE_MAX, localized,
  type InboxInquiry, type InboxOrder, type InboxUpdate,
} from "@/lib/inbox-types";
import { formatMinorAmount } from "@/lib/money";

// The admin Orders & enquiries screen (dispatchers and owners): Merch order requests and Work With Us enquiries in one list,
// newest first. Opening one shows everything the visitor sent; staff set where it stands and keep a note. Nothing is paid on the
// site, so an order is answered by phone or email. Investor enquiries are listed for owners only (the server leaves them out).

const words = {
  mn: {
    title: "Захиалга, санал", intro: "Merch дэлгүүрийн захиалга болон «Хамтран ажиллах» хэсгээс ирсэн санал. Төлбөр сайт дээр авдаггүй тул утас, имэйлээр холбогдоно.",
    loading: "Ачаалж байна…", empty: "Одоогоор юу ч ирээгүй байна.", none: "Энэ шүүлтүүрт тохирох зүйл алга.",
    all: "Бүгд", orders: "Merch захиалга", partner: "Хамтын ажиллагаа", investor: "Хөрөнгө оруулалт", openOnly: "Зөвхөн шийдээгүй",
    colDate: "Огноо", colKind: "Төрөл", colWho: "Хэн", colWhat: "Юу", colState: "Төлөв", open: "Нээх",
    back: "← Жагсаалт руу", save: "Хадгалах", saving: "Хадгалж байна…", saved: "Хадгаллаа.",
    status: "Төлөв", staffNote: "Ажилтны тэмдэглэл (зөвхөн админд харагдана)", lastChange: "Сүүлд өөрчилсөн",
    phone: "Утас", email: "Имэйл", address: "Хаяг", note: "Үйлчлүүлэгчийн тэмдэглэл", items: "Бараа", total: "Нийт",
    priceOnRequest: "Үнийг тохиролцоно", organization: "Байгууллага", interest: "Сонирхол", message: "Зурвас", language: "Хэл",
    langs: { mn: "Монгол", en: "Англи" },
    orderStatus: { requested: "Шинэ", confirmed: "Баталгаажсан", fulfilled: "Хүлээлгэн өгсөн", cancelled: "Цуцалсан" },
    inquiryStatus: { new: "Шинэ", read: "Харсан", closed: "Хаасан" },
  },
  en: {
    title: "Orders & enquiries", intro: "Merch shop orders and enquiries from the Work With Us section. Nothing is paid on the site, so answer by phone or email.",
    loading: "Loading…", empty: "Nothing has come in yet.", none: "Nothing matches this filter.",
    all: "All", orders: "Merch orders", partner: "Partnership", investor: "Investment", openOnly: "Only open ones",
    colDate: "Date", colKind: "Type", colWho: "From", colWhat: "What", colState: "Status", open: "Open",
    back: "← Back to the list", save: "Save", saving: "Saving…", saved: "Saved.",
    status: "Status", staffNote: "Staff note (only shown in the admin)", lastChange: "Last changed",
    phone: "Phone", email: "Email", address: "Address", note: "Customer's note", items: "Items", total: "Total",
    priceOnRequest: "Price on request", organization: "Organisation", interest: "Interest", message: "Message", language: "Language",
    langs: { mn: "Mongolian", en: "English" },
    orderStatus: { requested: "New", confirmed: "Confirmed", fulfilled: "Handed over", cancelled: "Cancelled" },
    inquiryStatus: { new: "New", read: "Seen", closed: "Closed" },
  },
};

type Entry = { type: "order"; item: InboxOrder } | { type: "inquiry"; item: InboxInquiry };
type Filter = "all" | "orders" | "partner" | "investor";
const isOpen = (entry: Entry) => entry.type === "order"
  ? entry.item.status === "requested" || entry.item.status === "confirmed"
  : entry.item.status !== "closed";

export default function InboxAdmin({ locale }: { locale: TextLocale }) {
  const w = words[locale];
  const [orders, setOrders] = useState<InboxOrder[] | null>(null);
  const [inquiries, setInquiries] = useState<InboxInquiry[]>([]);
  const [owner, setOwner] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [openOnly, setOpenOnly] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let current = true;
    fetch("/api/admin/inbox", { cache: "no-store" })
      .then(async (response) => {
        const value = await response.json() as { ok?: boolean; error?: string; owner?: boolean; orders?: InboxOrder[]; inquiries?: InboxInquiry[] };
        if (!response.ok || !value.ok) throw new Error(value.error ?? "Request failed.");
        if (!current) return;
        setOrders(value.orders ?? []); setInquiries(value.inquiries ?? []); setOwner(!!value.owner);
      })
      .catch((cause) => { if (current) setError(cause instanceof Error ? cause.message : String(cause)); });
    return () => { current = false; };
  }, []);

  const entries: Entry[] = [
    ...(orders ?? []).map((item) => ({ type: "order" as const, item })),
    ...inquiries.map((item) => ({ type: "inquiry" as const, item })),
  ].sort((a, b) => b.item.createdAt.localeCompare(a.item.createdAt));
  const shown = entries.filter((entry) =>
    (filter === "all" || (filter === "orders" ? entry.type === "order" : entry.type === "inquiry" && entry.item.kind === filter)) &&
    (!openOnly || isOpen(entry)));
  const keyOf = (entry: Entry) => `${entry.type}:${entry.item.id}`;
  const current = entries.find((entry) => keyOf(entry) === selected) ?? null;

  const kindLabel = (entry: Entry) => entry.type === "order" ? w.orders : w[entry.item.kind];
  const statusLabel = (entry: Entry) => entry.type === "order" ? w.orderStatus[entry.item.status] : w.inquiryStatus[entry.item.status];
  const fresh = (entry: Entry) => entry.type === "order" ? entry.item.status === "requested" : entry.item.status === "new";
  const money = (amount: number | null, currency: string) => amount === null ? w.priceOnRequest : formatMinorAmount(amount, currency, locale);
  const summary = (entry: Entry) => {
    if (entry.type === "inquiry") return entry.item.interest || entry.item.message.slice(0, 80);
    const first = entry.item.items[0];
    const more = entry.item.items.length > 1 ? ` +${entry.item.items.length - 1}` : "";
    return first ? `${localized(first.name, locale)} × ${first.qty}${more} · ${money(entry.item.totalMinor, entry.item.currency)}` : "";
  };

  function open(entry: Entry) {
    setSelected(keyOf(entry)); setStatus(entry.item.status); setNote(entry.item.staffNote); setNotice(""); setError("");
    // Opening a new enquiry marks it as seen, the way an email does; the status can still be set back.
    if (entry.type === "inquiry" && entry.item.status === "new") void save(entry, "read", entry.item.staffNote, true);
  }

  async function save(entry: Entry, nextStatus: string, nextNote: string, quiet = false) {
    setBusy(true); setError("");
    try {
      const body = { kind: entry.type, id: entry.item.id, status: nextStatus, staffNote: nextNote } as InboxUpdate;
      const response = await fetch("/api/admin/inbox", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const value = await response.json() as { ok?: boolean; error?: string; order?: InboxOrder; inquiry?: InboxInquiry };
      if (!response.ok || !value.ok) throw new Error(value.error ?? "Request failed.");
      if (value.order) { const saved = value.order; setOrders((list) => (list ?? []).map((item) => item.id === saved.id ? saved : item)); }
      if (value.inquiry) { const saved = value.inquiry; setInquiries((list) => list.map((item) => item.id === saved.id ? saved : item)); }
      setStatus(nextStatus);
      if (!quiet) setNotice(w.saved);
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); } finally { setBusy(false); }
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (current) void save(current, status, note);
  }

  const filters: Filter[] = owner ? ["all", "orders", "partner", "investor"] : ["all", "orders", "partner"];
  return (
    <section className="admin-panel admin-users admin-inbox">
      <div className="admin-panel-heading"><div><h2>{w.title}</h2><p>{w.intro}</p></div></div>
      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {notice && <p className="admin-alert success" role="status">{notice}</p>}

      {current ? (
        <form className="admin-form" onSubmit={submit}>
          <p><button className="admin-link" type="button" onClick={() => { setSelected(null); setNotice(""); }}>{w.back}</button></p>
          <h3>{current.item.name} · <small>{kindLabel(current)} · {current.item.id}</small></h3>
          <dl className="admin-inbox__facts">
            <dt>{w.colDate}</dt><dd>{formatShortMoment(current.item.createdAt, locale)}</dd>
            <dt>{w.language}</dt><dd>{w.langs[current.item.locale]}</dd>
            {current.item.phone && <><dt>{w.phone}</dt><dd><a href={`tel:${current.item.phone.replace(/[^0-9+]/g, "")}`}>{current.item.phone}</a></dd></>}
            {current.item.email && <><dt>{w.email}</dt><dd><a href={`mailto:${current.item.email}`}>{current.item.email}</a></dd></>}
            {current.type === "order" ? (
              <>
                {current.item.address && <><dt>{w.address}</dt><dd>{current.item.address}</dd></>}
                <dt>{w.items}</dt>
                <dd><ul className="admin-inbox__items">{current.item.items.map((line, index) => (
                  <li key={index}>{localized(line.name, locale)}{line.variant ? ` (${localized(line.variant, locale)})` : ""} × {line.qty}
                    {" · "}{money(line.unitMinor === null ? null : line.unitMinor * line.qty, current.item.currency)}</li>
                ))}</ul></dd>
                <dt>{w.total}</dt><dd><strong>{money(current.item.totalMinor, current.item.currency)}</strong></dd>
                {current.item.note && <><dt>{w.note}</dt><dd className="admin-inbox__text">{current.item.note}</dd></>}
              </>
            ) : (
              <>
                {current.item.organization && <><dt>{w.organization}</dt><dd>{current.item.organization}</dd></>}
                {current.item.interest && <><dt>{w.interest}</dt><dd>{current.item.interest}</dd></>}
                <dt>{w.message}</dt><dd className="admin-inbox__text">{current.item.message}</dd>
              </>
            )}
          </dl>
          <label>{w.status}
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              {current.type === "order"
                ? ORDER_STATUSES.map((value) => <option key={value} value={value}>{w.orderStatus[value]}</option>)
                : INQUIRY_STATUSES.map((value) => <option key={value} value={value}>{w.inquiryStatus[value]}</option>)}
            </select>
          </label>
          <label>{w.staffNote} <small>({note.length}/{STAFF_NOTE_MAX})</small>
            <textarea rows={4} maxLength={STAFF_NOTE_MAX} value={note} onChange={(event) => setNote(event.target.value)} />
          </label>
          {current.item.updatedBy && <p><small>{w.lastChange}: {current.item.updatedBy} · {formatShortMoment(current.item.updatedAt, locale)}</small></p>}
          <div className="admin-blog__actions"><button className="btn" type="submit" disabled={busy}>{busy ? w.saving : w.save}</button></div>
        </form>
      ) : orders === null ? (
        !error && <div className="admin-empty">{w.loading}</div>
      ) : (
        <>
          <div className="admin-filter-chips" role="group" aria-label={w.colKind}>
            {filters.map((value) => (
              <button key={value} type="button" className={filter === value ? "is-active" : undefined} aria-pressed={filter === value} onClick={() => setFilter(value)}>
                {w[value]} <span>({entries.filter((entry) => value === "all" || (value === "orders" ? entry.type === "order" : entry.type === "inquiry" && entry.item.kind === value)).filter((entry) => !openOnly || isOpen(entry)).length})</span>
              </button>
            ))}
            <label className="admin-tag-picker__option"><input type="checkbox" checked={openOnly} onChange={(event) => setOpenOnly(event.target.checked)} /> {w.openOnly}</label>
          </div>
          {entries.length === 0 ? <div className="admin-empty">{w.empty}</div> : shown.length === 0 ? <div className="admin-empty">{w.none}</div> : (
            <div className="admin-table-wrap"><table className="admin-table">
              <thead><tr><th>{w.colDate}</th><th>{w.colKind}</th><th>{w.colWho}</th><th>{w.colWhat}</th><th>{w.colState}</th><th /></tr></thead>
              <tbody>
                {shown.map((entry) => (
                  <tr key={keyOf(entry)}>
                    <td data-label={w.colDate}>{formatShortMoment(entry.item.createdAt, locale)}</td>
                    <td data-label={w.colKind}>{kindLabel(entry)}</td>
                    <td data-label={w.colWho}>
                      <button className="admin-link" type="button" onClick={() => open(entry)}><strong>{entry.item.name}</strong></button>
                      <br /><small>{entry.item.phone || entry.item.email}</small>
                    </td>
                    <td data-label={w.colWhat}>{summary(entry)}</td>
                    <td data-label={w.colState}><span className={`admin-state${fresh(entry) ? " is-live" : ""}`}>{statusLabel(entry)}</span></td>
                    <td><button className="admin-link" type="button" onClick={() => open(entry)}>{w.open}</button></td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
        </>
      )}
    </section>
  );
}
