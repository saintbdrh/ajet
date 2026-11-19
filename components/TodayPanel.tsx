"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import type { TodayItem } from "@/lib/today";

const words = {
  mn: {
    title: "Өнөөдөр хийх зүйл", intro: "Дарахад тухайн хэсэг нээгдэнэ. Тоо 0 бол тэр хэсэгт хийх зүйл алга.", open: "Нээх", refresh: "Шинэчлэх",
    loading: "Ачаалж байна…", clear: "Одоогоор хийх шаардлагатай зүйл алга. Сайн ажиллаалаа!", failed: "Мэдээллийг ачаалж чадсангүй.",
    items: {
      new_requests: "шинэ хүсэлт, хэн ч хараахан үзээгүй", in_review: "хянаж байгаа хүсэлт",
      waiting_client: "санал илгээсэн, үйлчлүүлэгчийн хариуг хүлээж байна", awaiting_confirmation: "үйлчлүүлэгч зөвшөөрсөн, нислэгийг баталгаажуулах хэрэгтэй",
      flights_soon: "ирэх 7 хоногт баталгаажсан нислэг", new_applications: "шинэ ажлын анкет",
      licences: "дууссан эсвэл 60 хоногт дуусах үнэмлэх", failed_messages: "илгээгдээгүй мэдэгдэл (сүүлийн 14 хоног)",
    } as Record<TodayItem["id"], string>,
  },
  en: {
    title: "What to do today", intro: "Click one to open that screen. A 0 means there is nothing to do there.", open: "Open", refresh: "Refresh",
    loading: "Loading…", clear: "Nothing needs your attention right now. Nice work!", failed: "Could not load this.",
    items: {
      new_requests: "new requests nobody has looked at yet", in_review: "requests being reviewed",
      waiting_client: "offers sent, waiting for the client's answer", awaiting_confirmation: "approved by the client; you need to confirm the flight",
      flights_soon: "confirmed flights in the next 7 days", new_applications: "new job applications",
      licences: "licences expired or expiring within 60 days", failed_messages: "messages that failed to send (last 14 days)",
    } as Record<TodayItem["id"], string>,
  },
};

export default function TodayPanel({ locale, onOpen }: { locale: Locale; onOpen: (tab: TodayItem["tab"], filter?: string) => void }) {
  const w = words[locale];
  const [items, setItems] = useState<TodayItem[] | null>(null);
  const [error, setError] = useState("");
  const [round, setRound] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/today", { cache: "no-store" })
      .then((response) => response.json().then((json) => ({ response, value: json as { ok?: boolean; items?: TodayItem[] } })))
      .then(({ response, value }) => {
        if (cancelled) return;
        if (!response.ok || !value.ok || !value.items) { setError(w.failed); return; }
        setItems(value.items); setError("");
      })
      .catch(() => { if (!cancelled) setError(w.failed); });
    return () => { cancelled = true; };
  }, [round, w.failed]);

  const allClear = items !== null && items.every((item) => item.count === 0 || !item.urgent);
  return (
    <section className="admin-panel admin-today">
      <div className="admin-panel-heading"><div><h2>{w.title}</h2><p>{w.intro}</p></div><button type="button" className="admin-link" onClick={() => setRound((value) => value + 1)}>↻ {w.refresh}</button></div>
      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {!items && !error && <div className="admin-empty">{w.loading}</div>}
      {items && allClear && <p className="admin-alert success" role="status">{w.clear}</p>}
      {items && <ul className="admin-today-list">{items.map((item) => (
        <li key={item.id} className={item.count > 0 && item.urgent ? "needs-action" : undefined}>
          <button type="button" onClick={() => onOpen(item.tab, item.filter)}>
            <strong>{item.count}</strong>
            <span>{w.items[item.id]}</span>
            <small>{w.open} ›</small>
          </button>
        </li>
      ))}</ul>}
    </section>
  );
}
