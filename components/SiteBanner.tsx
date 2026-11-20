"use client";

import { useEffect, useState } from "react";

// The announcement strip at the bottom of every public page (text from the admin Banner screen). A visitor can close it;
// it stays closed in this browser until staff change the announcement.

const KEY = "ajet-banner-closed";

export default function SiteBanner({ text, linkUrl, linkLabel, version, closeLabel }: { text: string; linkUrl: string; linkLabel: string; version: string; closeLabel: string }) {
  const [closed, setClosed] = useState(true);
  useEffect(() => {
    let value = "";
    try { value = localStorage.getItem(KEY) ?? ""; } catch { /* storage blocked: show it */ }
    const timer = setTimeout(() => setClosed(value === version), 0);
    return () => clearTimeout(timer);
  }, [version]);
  if (closed) return null;
  const close = () => { try { localStorage.setItem(KEY, version); } catch { /* ignore */ } setClosed(true); };
  return (
    <aside className="site-banner" aria-label={text}>
      <p>{text}{linkUrl && <> <a href={linkUrl} {...(linkUrl.startsWith("https://") ? { target: "_blank", rel: "noopener" } : {})}>{linkLabel || "→"}</a></>}</p>
      <button type="button" onClick={close} aria-label={closeLabel}>×</button>
    </aside>
  );
}
