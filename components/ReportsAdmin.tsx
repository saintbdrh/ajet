"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { formatMinorAmount } from "@/lib/money";

// Reports: requests and how many became flights, flights flown, busiest routes and services, offer values and the most
// frequent customers. Only counted from what is stored; offer values are the amounts staff entered on offers.

type Report = {
  months: number;
  monthly: Array<{ month: string; requests: number; won: number; legs: number; km: number; minutes: number; passengers: number }>;
  funnel: { requests: number; offered: number; approved: number; confirmed: number; completed: number; lost: number };
  routes: Array<{ origin: string; destination: string; requests: number; won: number }>;
  services: Array<{ service: string; requests: number }>;
  offers: Array<{ currency: string; sent: number; sentMinor: number; approved: number; approvedMinor: number }>;
  customers: Array<{ id: string; name: string; requests: number; won: number }>;
};

const words = {
  mn: {
    title: "Тайлан", intro: "Хүсэлт, нислэг, чиглэл, үнийн саналын тоо баримт. Зөвхөн системд бүртгэгдсэнийг тоолно; үнийн дүн нь ажилтны оруулсан саналаас гарна.",
    period: "Хугацаа", monthsN: (n: number) => `Сүүлийн ${n} сар`, loading: "Ачаалж байна…",
    requests: "Хүсэлт", won: "Баталгаажсан", rate: "Баталгаажсан хувь", flights: "Нислэг (хэсэг)", km: "Км", hours: "Нислэгийн цаг", passengers: "Зорчигч",
    byMonth: "Сараар", month: "Сар", funnel: "Хүсэлтээс нислэг хүртэл", offered: "Үнийн санал илгээсэн", approved: "Үйлчлүүлэгч зөвшөөрсөн", confirmed: "Баталгаажсан", completed: "Дууссан", lost: "Татгалзсан / хугацаа дууссан",
    routes: "Их хүсэлттэй чиглэл", route: "Чиглэл", services: "Үйлчилгээ", service: "Төрөл", offers: "Үнийн санал", currency: "Валют", sent: "Илгээсэн", approvedValue: "Зөвшөөрсөн",
    customers: "Байнгын үйлчлүүлэгч", name: "Нэр", none: "Мэдээлэл алга.", download: "⇩ Excel-д татах",
    serviceNames: { charter: "Чартер нислэг", catering: "Хоол, үйлчилгээ", photography: "Агаарын зураг авалт", vehicle: "Машин түрээс" } as Record<string, string>,
  },
  en: {
    title: "Reports", intro: "Requests, flights, routes and offers. Only what is recorded in the system is counted; offer values come from the amounts staff entered.",
    period: "Period", monthsN: (n: number) => `Last ${n} months`, loading: "Loading…",
    requests: "Requests", won: "Confirmed", rate: "Confirmed rate", flights: "Flight legs", km: "Km", hours: "Flight hours", passengers: "Passengers",
    byMonth: "By month", month: "Month", funnel: "From request to flight", offered: "Offer sent", approved: "Client approved", confirmed: "Confirmed", completed: "Completed", lost: "Declined / expired",
    routes: "Most requested routes", route: "Route", services: "Services", service: "Type", offers: "Offers", currency: "Currency", sent: "Sent", approvedValue: "Approved",
    customers: "Most frequent customers", name: "Name", none: "No data yet.", download: "⇩ Download for Excel",
    serviceNames: { charter: "Charter flight", catering: "Catering", photography: "Aerial photography", vehicle: "Vehicle rental" } as Record<string, string>,
  },
};

const percent = (part: number, whole: number) => whole ? `${Math.round((part / whole) * 100)}%` : "—";

export default function ReportsAdmin({ locale }: { locale: Locale }) {
  const w = words[locale];
  const [months, setMonths] = useState(12);
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let current = true;
    fetch(`/api/admin/reports?months=${months}`, { cache: "no-store" })
      .then((response) => response.json() as Promise<Report & { ok?: boolean; error?: string }>)
      .then((value) => { if (!current) return; if (value.ok) { setReport(value); setError(""); } else setError(value.error ?? "Request failed."); })
      .catch((cause) => { if (current) setError(cause instanceof Error ? cause.message : String(cause)); });
    return () => { current = false; };
  }, [months]);

  const monthName = (key: string) => {
    const [year, month] = key.split("-").map(Number);
    return new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : "en-GB", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, 1)));
  };
  const number = (value: number) => new Intl.NumberFormat(locale === "mn" ? "mn-MN" : "en-GB").format(value);

  function download() {
    if (!report) return;
    const rows = [[w.month, w.requests, w.won, w.flights, w.km, w.hours, w.passengers],
      ...report.monthly.map((row) => [row.month, row.requests, row.won, row.legs, row.km, (row.minutes / 60).toFixed(1), row.passengers])];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    link.download = `ajet-report-${report.monthly.at(-1)?.month ?? "all"}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  const totals = report?.monthly.reduce((sum, row) => ({
    requests: sum.requests + row.requests, won: sum.won + row.won, legs: sum.legs + row.legs, km: sum.km + row.km, minutes: sum.minutes + row.minutes, passengers: sum.passengers + row.passengers,
  }), { requests: 0, won: 0, legs: 0, km: 0, minutes: 0, passengers: 0 });
  const peak = Math.max(1, ...(report?.monthly.map((row) => row.requests) ?? [1]));

  return (
    <section className="admin-panel admin-users admin-reports">
      <div className="admin-panel-heading"><div><h2>{w.title}</h2><p>{w.intro}</p></div></div>
      <div className="request-tools">
        <label className="admin-reports__period">{w.period}
          <select value={months} onChange={(event) => setMonths(Number(event.target.value))}>
            {[3, 6, 12, 24].map((value) => <option key={value} value={value}>{w.monthsN(value)}</option>)}
          </select>
        </label>
        <button type="button" className="admin-link" onClick={download} disabled={!report}>{w.download}</button>
      </div>
      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {!report || !totals ? (!error && <div className="admin-empty">{w.loading}</div>) : (
        <>
          <ul className="admin-reports__tiles">
            <li><span>{w.requests}</span><strong>{number(totals.requests)}</strong></li>
            <li><span>{w.rate}</span><strong>{percent(totals.won, totals.requests)}</strong></li>
            <li><span>{w.flights}</span><strong>{number(totals.legs)}</strong></li>
            <li><span>{w.km}</span><strong>{number(totals.km)}</strong></li>
            <li><span>{w.hours}</span><strong>{number(Math.round(totals.minutes / 6) / 10)}</strong></li>
          </ul>

          <h3>{w.byMonth}</h3>
          <div className="admin-table-wrap"><table className="admin-table admin-reports__months">
            <thead><tr><th>{w.month}</th><th>{w.requests}</th><th>{w.won}</th><th>{w.flights}</th><th>{w.km}</th><th>{w.hours}</th></tr></thead>
            <tbody>{report.monthly.map((row) => (
              <tr key={row.month}>
                <td data-label={w.month}>{monthName(row.month)}</td>
                <td data-label={w.requests}>
                  <span className="admin-bar" aria-hidden="true"><span style={{ width: `${(row.requests / peak) * 100}%` }} /><span className="admin-bar__won" style={{ width: `${(row.won / peak) * 100}%` }} /></span>
                  {row.requests}
                </td>
                <td data-label={w.won}>{row.won}</td>
                <td data-label={w.flights}>{row.legs}</td>
                <td data-label={w.km}>{number(row.km)}</td>
                <td data-label={w.hours}>{(row.minutes / 60).toFixed(1)}</td>
              </tr>
            ))}</tbody>
          </table></div>

          <div className="admin-reports__grid">
            <div>
              <h3>{w.funnel}</h3>
              <ul className="admin-reports__funnel">
                {([["requests", w.requests], ["offered", w.offered], ["approved", w.approved], ["confirmed", w.confirmed], ["completed", w.completed], ["lost", w.lost]] as const).map(([key, label]) => (
                  <li key={key}>
                    <span>{label}</span>
                    <span className="admin-bar" aria-hidden="true"><span style={{ width: `${report.funnel.requests ? (report.funnel[key] / report.funnel.requests) * 100 : 0}%` }} /></span>
                    <strong>{report.funnel[key]}</strong><small>{key === "requests" ? "" : percent(report.funnel[key], report.funnel.requests)}</small>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3>{w.routes}</h3>
              {report.routes.length === 0 ? <p>{w.none}</p> : (
                <table className="admin-table"><tbody>{report.routes.map((row) => (
                  <tr key={`${row.origin}-${row.destination}`}><td data-label={w.route}>{row.origin} → {row.destination}</td><td data-label={w.requests}>{row.requests}</td><td data-label={w.won}><small>{w.won}: {row.won}</small></td></tr>
                ))}</tbody></table>
              )}
            </div>
            <div>
              <h3>{w.services}</h3>
              {report.services.length === 0 ? <p>{w.none}</p> : (
                <table className="admin-table"><tbody>{report.services.map((row) => (
                  <tr key={row.service}><td data-label={w.service}>{w.serviceNames[row.service] ?? row.service}</td><td data-label={w.requests}>{row.requests}</td></tr>
                ))}</tbody></table>
              )}
            </div>
            <div>
              <h3>{w.offers}</h3>
              {report.offers.length === 0 ? <p>{w.none}</p> : (
                <table className="admin-table">
                  <thead><tr><th>{w.currency}</th><th>{w.sent}</th><th>{w.approvedValue}</th></tr></thead>
                  <tbody>{report.offers.map((row) => (
                    <tr key={row.currency}>
                      <td data-label={w.currency}>{row.currency}</td>
                      <td data-label={w.sent}>{formatMinorAmount(row.sentMinor, row.currency, locale)}<small>× {row.sent}</small></td>
                      <td data-label={w.approvedValue}>{formatMinorAmount(row.approvedMinor, row.currency, locale)}<small>× {row.approved}</small></td>
                    </tr>
                  ))}</tbody>
                </table>
              )}
            </div>
            <div>
              <h3>{w.customers}</h3>
              {report.customers.length === 0 ? <p>{w.none}</p> : (
                <table className="admin-table"><tbody>{report.customers.map((row) => (
                  <tr key={row.id}><td data-label={w.name}>{row.name}</td><td data-label={w.requests}>{row.requests}</td><td data-label={w.won}><small>{w.won}: {row.won}</small></td></tr>
                ))}</tbody></table>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
