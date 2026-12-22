"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useBrowserValue } from "@/lib/use-browser-value";

type Props = {
  src: string;
  /** Renders a muted, looping background video with this poster instead of an image. */
  video?: boolean;
  poster?: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
  loading?: "eager" | "lazy";
  fetchPriority?: "high" | "low" | "auto";
  /** For an image: smaller copies (photoSrcSet in lib/media.ts) and the width it is shown at, so phones load a small file. */
  srcSet?: string;
  sizes?: string;
  /**
   * For a video: a CSS selector of the element (usually the card) whose hover plays it. The film then loads and plays only while the
   * pointer or keyboard focus is on that element; touch screens and visitors who prefer reduced motion keep the poster.
   */
  hoverPlay?: string;
  /** For a video: <source> files in order of preference (videoSources in lib/media.ts), used instead of `src`. */
  sources?: { src: string; type: string }[];
  /** The photo slot markers (data-slot, data-image-key, …) that let the on-site editor find this element. */
  slotAttrs?: Record<`data-${string}`, string>;
};

export default function MediaView({ src, video = false, poster, alt, className, style, loading = "lazy", fetchPriority, srcSet, sizes, hoverPlay, sources, slotAttrs }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  // A lazy video gets its file only when it comes near the screen; until then the poster shows. With `autoPlay` the browser
  // otherwise downloads the whole film (1.5 MB for the Services card) on page load, far below the first screen.
  const [seen, setNear] = useState(loading === "eager" && !hoverPlay);
  // Without IntersectionObserver there is no way to wait, so the film loads at once.
  const noObserver = useBrowserValue(() => !("IntersectionObserver" in window), false);
  const near = seen || (noObserver && !hoverPlay);
  const [hovering, setHovering] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || near || hoverPlay) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { setNear(true); observer.disconnect(); }
    }, { rootMargin: "400px 0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, [near, video, hoverPlay]);

  // Play on hover: listen on the card, and load the film the first time it is hovered.
  useEffect(() => {
    const element = ref.current;
    if (!element || !hoverPlay) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const target = element.closest(hoverPlay) ?? element;
    const enter = () => { setNear(true); setHovering(true); };
    const leave = (event: Event) => {
      if (event.type === "focusout" && target.contains((event as FocusEvent).relatedTarget as Node | null)) return;
      setHovering(false);
    };
    target.addEventListener("mouseenter", enter);
    target.addEventListener("mouseleave", leave);
    target.addEventListener("focusin", enter);
    target.addEventListener("focusout", leave);
    return () => {
      target.removeEventListener("mouseenter", enter);
      target.removeEventListener("mouseleave", leave);
      target.removeEventListener("focusin", enter);
      target.removeEventListener("focusout", leave);
    };
  }, [hoverPlay]);

  useEffect(() => {
    const element = ref.current;
    if (!element || !near) return;
    if (hoverPlay) {
      if (hovering) void element.play().catch(() => {});
      else element.pause();
      return;
    }
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      if (query.matches) element.pause();
      else void element.play().catch(() => {});
    };
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, [src, near, hoverPlay, hovering]);

  if (!video) {
    return <img {...slotAttrs} className={className} src={src} srcSet={srcSet} sizes={srcSet ? sizes : undefined} alt={alt} loading={loading} fetchPriority={fetchPriority} style={style} />;
  }
  return (
    <video
      {...slotAttrs}
      // <source> children are read only when the element is created, so a lazy film gets a new element once it is near.
      key={sources ? String(near) : undefined}
      ref={ref}
      className={className}
      src={near && !sources ? src : undefined}
      poster={poster}
      style={style}
      muted
      loop
      playsInline
      autoPlay={near && !hoverPlay}
      preload={near ? (loading === "eager" || hoverPlay ? "auto" : "metadata") : "none"}
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
    >
      {near && sources?.map((source) => <source key={source.src} src={source.src} type={source.type} />)}
    </video>
  );
}
