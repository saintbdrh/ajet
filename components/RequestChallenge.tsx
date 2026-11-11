"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

type ChallengeApi = {
  render: (container: HTMLElement, options: { sitekey: string }) => string;
  remove: (id: string) => void;
};

/** Mount explicitly: the enquiry's final step can appear after the script loads. */
export default function RequestChallenge({ siteKey }: { siteKey: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const api = (window as Window & { turnstile?: ChallengeApi }).turnstile;
    if (!ready || !api || !container.current) return;
    const id = api.render(container.current, { sitekey: siteKey });
    return () => api.remove(id);
  }, [ready, siteKey]);
  return <>
    <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={() => setReady(true)} />
    <div className="concierge-full" ref={container} />
  </>;
}
