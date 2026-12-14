"use client";

import Link from "next/link";
import { useState } from "react";
import { mediaUrl, photoSrcSet } from "@/lib/media";

// The home page's six services as an editorial list: numbered rows (name, one line, arrow) beside one large photo that changes to the
// row the visitor points at or tabs to. On a phone or tablet the large photo is hidden and every row shows its own photo above it.

/** slot and style: the photo slot (on-site editor) and its focal point, lib/photos.ts slotPhoto. */
export type ShowcaseItem = { id: string; title: string; line: string; href: string; photo: string; alt: string; slot?: string; style?: React.CSSProperties };

const arrow = <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

export default function ServiceShowcase({ items }: { items: ShowcaseItem[] }) {
  const [active, setActive] = useState(0);
  return (
    <div className="nd-showcase">
      <div className="nd-showcase__stage" aria-hidden="true">
        {items.map((item, index) => (
          <img key={item.id} src={mediaUrl(item.photo)} srcSet={photoSrcSet(item.photo)} sizes="(max-width: 1024px) 1px, 46vw" alt="" style={item.style} data-slot={item.slot}
            loading={index === 0 ? "eager" : "lazy"} decoding="async" data-on={index === active} />
        ))}
      </div>
      <ol className="nd-showcase__list">
        {items.map((item, index) => (
          <li key={item.id} id={item.id} className="nd-showcase__row" data-on={index === active}
            onMouseEnter={() => setActive(index)} onFocus={() => setActive(index)}>
            <img className="nd-showcase__thumb" src={mediaUrl(item.photo)} srcSet={photoSrcSet(item.photo)} sizes="(max-width: 1024px) 92vw, 1px" style={item.style} data-slot={item.slot}
              alt={item.alt} loading="lazy" decoding="async" width="640" height="400" />
            <span className="nd-showcase__index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            <div className="nd-showcase__text">
              <h3><Link href={item.href} className="nd-stretch">{item.title}</Link></h3>
              <p>{item.line}</p>
            </div>
            <span className="nd-showcase__go" aria-hidden="true">{arrow}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
