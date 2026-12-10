"use client";

import { Fragment, useCallback, useEffect, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/i18n";

// The helicopter schedule (client brief 10.1): two weeks at a time, one row per helicopter and one for requests without a helicopter
// yet. Each day shows the confirmed flights (holding their time), requests still being arranged (Pending), cancelled ones
// (Cancelled, kept for reference), and blocks: manual blocks and maintenance. Dispatchers add a block for a helicopter (or every
// helicopter) and remove it again. Confirmed flights block their own time and free it when cancelled; double bookings are refused
// when a flight is confirmed and when a block would cover a confirmed flight. All times are Ulaanbaatar time.

type Span = { day: string; time: string };
type Booking = {
  id: string; name: string; route: string; passengers: number; status: string; state: "pending" | "confirmed" | "cancelled";
  service: string; aircraftId: string | null; secondAircraftId?: string | null; date: string; time: string; from: Span | null; until: Span | null;
};
type Block = { id: string; aircraftId: string | null; kind: "block" | "maintenance"; note: string; createdBy: string; from: Span; until: Span };
type Aircraft = { id: string; name: string; seats: number | null; published: boolean };
type Data = { aircraft: Aircraft[]; bookings: Booking[]; blocks: Block[] };
type State = Booking["state"];

const words = {
  mn: {
    title: "Нисдэг тэрэгний хуваарь", intro: "Нисдэг тэрэг бүрийн захиалга, хаалт, засвар үйлчилгээ. Баталгаажсан захиалга тухайн цагийг автоматаар хаана; цуцлагдвал цаг нээгдэнэ.",
    prev: "Өмнөх 2 долоо хоног", next: "Дараах 2 долоо хоног", today: "Өнөөдөр", loading: "Ачаалж байна…", failed: "Хуваарийг ачаалж чадсангүй.",
    unassigned: "Нисдэг тэрэг оноогоогүй", all: "Бүх нисдэг тэрэг", hidden: "нийтлэгдээгүй",
    states: { pending: "Хүлээгдэж буй", confirmed: "Баталгаажсан", cancelled: "Цуцлагдсан" } as Record<State, string>,
    kinds: { block: "Хаалт", maintenance: "Засвар, техникийн үзлэг" }, booking: "Захиалга",
    addTitle: "Цаг хаах", aircraft: "Нисдэг тэрэг", kind: "Төрөл", from: "Эхлэх", until: "Дуусах", note: "Тайлбар (заавал биш)",
    add: "Хаалт нэмэх", adding: "Нэмж байна…", added: "Хаалт нэмэгдлээ.", remove: "Хаалт устгах", removed: "Хаалт устгагдлаа.",
    confirmRemove: "Энэ хаалтыг устгах уу? Тухайн цаг дахин захиалгад нээгдэнэ.", none: "—", people: "хүн",
    days: ["Ня", "Да", "Мя", "Лх", "Пү", "Ба", "Бя"],
  },
  en: {
    title: "Helicopter schedule", intro: "Each helicopter's bookings, blocks and maintenance. A confirmed booking blocks its time automatically; cancelling it frees the time.",
    prev: "Previous two weeks", next: "Next two weeks", today: "Today", loading: "Loading…", failed: "Could not load the schedule.",
    unassigned: "No helicopter assigned", all: "Every helicopter", hidden: "not published",
    states: { pending: "Pending", confirmed: "Confirmed", cancelled: "Cancelled" } as Record<State, string>,
    kinds: { block: "Block", maintenance: "Maintenance / inspection" }, booking: "Booking",
    addTitle: "Block time", aircraft: "Helicopter", kind: "Type", from: "From", until: "Until", note: "Note (optional)",
    add: "Add block", adding: "Adding…", added: "Block added.", remove: "Remove block", removed: "Block removed.",
    confirmRemove: "Remove this block? The time becomes bookable again.", none: "—", people: "people",
    days: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  },
};

const DAYS = 14;
const todayUb = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ulaanbaatar" });
const addDays = (day: string, count: number) => new Date(Date.parse(`${day}T00:00:00Z`) + count * 86_400_000).toISOString().slice(0, 10);
const covers = (from: Span, until: Span, day: string) => from.day <= day && until.day >= day && !(until.day === day && until.time === "00:00" && from.day !== day);

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { cache: "no-store", ...init });
  const body = (await response.json().catch(() => null)) as ({ ok?: boolean; error?: string } & T) | null;
  if (!response.ok || !body?.ok) throw new Error(body?.error ?? "The request failed.");
  return body;
}

export default function FlightSchedule({ locale, onOpen }: { locale: Locale; onOpen: (id: string) => void }) {
  const w = words[locale];
  const [start, setStart] = useState(() => todayUb());
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [show, setShow] = useState<Record<State, boolean>>({ pending: true, confirmed: true, cancelled: false });
  const [form, setForm] = useState(() => ({ aircraftId: "", kind: "maintenance" as Block["kind"], startDate: todayUb(), startTime: "07:00", endDate: todayUb(), endTime: "19:00", note: "" }));
  const [busy, setBusy] = useState(false);
  const end = addDays(start, DAYS - 1);
  const days = Array.from({ length: DAYS }, (_, index) => addDays(start, index));
  const today = todayUb();

  const load = useCallback(async () => {
    try {
      const body = await call<Data>(`/api/admin/schedule?from=${start}&to=${end}`);
      setData({ aircraft: body.aircraft, bookings: body.bookings, blocks: body.blocks }); setError("");
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : w.failed);
    }
  }, [start, end, w.failed]);
  useEffect(() => { void load(); }, [load]);

  async function addBlock(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setNotice(""); setError("");
    try {
      await call("/api/admin/schedule", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, aircraftId: form.aircraftId || null }),
      });
      setNotice(w.added); setForm((current) => ({ ...current, note: "" })); await load();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : w.failed);
    } finally { setBusy(false); }
  }
  async function removeBlock(id: string) {
    if (!window.confirm(w.confirmRemove)) return;
    setBusy(true); setNotice(""); setError("");
    try {
      await call(`/api/admin/schedule?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      setNotice(w.removed); await load();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : w.failed);
    } finally { setBusy(false); }
  }

  const rows: { id: string | null; name: string; note?: string }[] = [
    ...(data?.aircraft ?? []).map((item) => ({ id: item.id, name: item.name, note: [item.seats ? `${item.seats} ${w.people}` : "", item.published ? "" : w.hidden].filter(Boolean).join(" · ") })),
    { id: null, name: w.unassigned },
  ];
  const known = new Set((data?.aircraft ?? []).map((item) => item.id));
  const bookingsIn = (rowId: string | null, day: string) => (data?.bookings ?? []).filter((item) => {
    if (!show[item.state]) return false;
    // A group of 9 to 16 holds both helicopters, so it shows on both rows.
    const rows = [item.aircraftId, item.secondAircraftId].filter((id): id is string => !!id && known.has(id));
    if (rowId === null ? rows.length > 0 : !rows.includes(rowId)) return false;
    return item.state === "confirmed" && item.from && item.until ? covers(item.from, item.until, day) : item.date === day;
  });
  const blocksIn = (rowId: string | null, day: string) => (data?.blocks ?? []).filter((item) =>
    (rowId === null ? item.aircraftId === null : item.aircraftId === rowId || item.aircraftId === null) && covers(item.from, item.until, day));
  const span = (from: Span, until: Span) => (from.day === until.day ? `${from.time}–${until.time}` : `${from.day} ${from.time} – ${until.day} ${until.time}`);
  const weekday = (day: string) => w.days[new Date(`${day}T00:00:00Z`).getUTCDay()];

  return (
    <section className="admin-panel flight-schedule">
      <div className="admin-panel-heading">
        <div><h2>{w.title}</h2><p>{w.intro}</p></div>
        <div className="flight-calendar__nav">
          <button type="button" className="admin-link" onClick={() => setStart(addDays(start, -DAYS))} aria-label={w.prev}>‹</button>
          <strong>{start} – {end}</strong>
          <button type="button" className="admin-link" onClick={() => setStart(addDays(start, DAYS))} aria-label={w.next}>›</button>
          <button type="button" className="admin-link" onClick={() => setStart(todayUb())}>{w.today}</button>
        </div>
      </div>

      <div className="flight-schedule__filters" role="group" aria-label={w.booking}>
        {(Object.keys(w.states) as State[]).map((state) => (
          <label key={state} className={`flight-schedule__chip is-${state}`}>
            <input type="checkbox" checked={show[state]} onChange={(event) => setShow((current) => ({ ...current, [state]: event.target.checked }))} /> {w.states[state]}
          </label>
        ))}
        <span className="flight-schedule__chip is-block">{w.kinds.block}</span>
        <span className="flight-schedule__chip is-maintenance">{w.kinds.maintenance}</span>
      </div>

      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {notice && <p className="admin-alert" role="status">{notice}</p>}
      {!data && !error && <div className="admin-empty">{w.loading}</div>}
      {data && (
        <div className="flight-schedule__scroll">
          <div className="flight-schedule__grid" role="grid" style={{ gridTemplateColumns: `minmax(150px, 1.2fr) repeat(${DAYS}, minmax(92px, 1fr))` }}>
            <div className="flight-schedule__corner" role="columnheader">{w.aircraft}</div>
            {days.map((day) => <div key={day} role="columnheader" className={`flight-schedule__day${day === today ? " is-today" : ""}`}><span>{weekday(day)}</span> {day.slice(5)}</div>)}
            {rows.map((row) => (
              <Fragment key={row.id ?? "unassigned"}>
                <div className="flight-schedule__aircraft" role="rowheader"><strong>{row.name}</strong>{row.note && <small>{row.note}</small>}</div>
                {days.map((day) => (
                  <div key={day} role="gridcell" className={`flight-schedule__cell${day === today ? " is-today" : ""}`}>
                    {blocksIn(row.id, day).map((block) => (
                      <button key={block.id} type="button" className={`flight-schedule__item is-${block.kind}`} disabled={busy} onClick={() => void removeBlock(block.id)}
                        title={`${w.kinds[block.kind]} · ${span(block.from, block.until)}${block.note ? ` · ${block.note}` : ""} · ${w.remove}`}>
                        <b>{w.kinds[block.kind]}</b> {span(block.from, block.until)}{block.note && ` · ${block.note}`}
                      </button>
                    ))}
                    {bookingsIn(row.id, day).map((item) => (
                      <button key={item.id} type="button" className={`flight-schedule__item is-${item.state}`} onClick={() => onOpen(item.id)}
                        title={`${w.states[item.state]} · ${item.name} · ${item.route}`}>
                        <b>{item.from && item.until ? span(item.from, item.until) : item.time || w.none}</b> {item.route} · {item.passengers}
                      </button>
                    ))}
                  </div>
                ))}
              </Fragment>
            ))}
          </div>
        </div>
      )}

      <form className="flight-schedule__form" onSubmit={addBlock}>
        <h3>{w.addTitle}</h3>
        <label>{w.aircraft}
          <select value={form.aircraftId} onChange={(event) => setForm({ ...form, aircraftId: event.target.value })}>
            <option value="">{w.all}</option>
            {(data?.aircraft ?? []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <label>{w.kind}
          <select value={form.kind} onChange={(event) => setForm({ ...form, kind: event.target.value as Block["kind"] })}>
            <option value="maintenance">{w.kinds.maintenance}</option>
            <option value="block">{w.kinds.block}</option>
          </select>
        </label>
        <label>{w.from}
          <span className="flight-schedule__when">
            <input type="date" required value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value, endDate: form.endDate < event.target.value ? event.target.value : form.endDate })} />
            <input type="time" required step={900} value={form.startTime} onChange={(event) => setForm({ ...form, startTime: event.target.value })} />
          </span>
        </label>
        <label>{w.until}
          <span className="flight-schedule__when">
            <input type="date" required min={form.startDate} value={form.endDate} onChange={(event) => setForm({ ...form, endDate: event.target.value })} />
            <input type="time" required step={900} value={form.endTime} onChange={(event) => setForm({ ...form, endTime: event.target.value })} />
          </span>
        </label>
        <label className="flight-schedule__note">{w.note}<input maxLength={300} value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} /></label>
        <button type="submit" className="btn sm" disabled={busy}>{busy ? w.adding : w.add}</button>
      </form>
    </section>
  );
}
