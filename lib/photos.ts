// Reading a photo slot where a page shows it (browser-safe).
//
//   const slots = await getMediaSlots();
//   <img {...photoProps(slots, "home-hero", locale)} width="2400" height="1614" />
//
// `data-slot` is how the on-site editor knows which slot an <img> shows, even when two slots start with the
// same file. Visitors get the same markup plus that one attribute.
import type { CSSProperties } from "react";
import type { Locale } from "@/lib/i18n";
import { defaultMediaSlots, mediaUrl, slotStill, type Localized, type MediaSlot } from "@/lib/media";
import { loc } from "@/lib/zh";

type PhotoFallback = { alt: Localized; focalX?: number; focalY?: number };

/** The fleet gallery's photo slots, in the order they are shown (Fleet page and the home Fleet section). */
export const fleetGallerySlots = [
  "fleet-gallery-1", "fleet-gallery-2", "fleet-gallery-3", "fleet-gallery-4", "fleet-gallery-5",
  "fleet-gallery-6", "fleet-gallery-7", "fleet-gallery-8", "fleet-gallery-9",
] as const;

/** The saved slot, else the built-in one. An unknown key is a coding mistake and fails loudly. */
export function photoOf(slots: readonly MediaSlot[], key: string, fallback?: string, fallbackMeta?: PhotoFallback): MediaSlot {
  const found = slots.find((slot) => slot.key === key) ?? defaultMediaSlots.find((slot) => slot.key === key);
  if (!found && fallback && fallbackMeta) {
    return {
      key, imageKey: fallback, posterKey: null, focalX: fallbackMeta.focalX ?? 50, focalY: fallbackMeta.focalY ?? 50,
      alt: fallbackMeta.alt, creditText: "", creditUrl: "",
    };
  }
  if (!found) throw new Error(`Unknown photo slot "${key}". Add it to lib/photo-slots.ts or provide its current photo.`);
  return found;
}

/**
 * For a picture that has its own source elsewhere (a service's photo from the Services screen): that `fallback` until an editor
 * saves a different picture in the slot, then the slot's. `image` is the key to build a srcset from. The focal point and the
 * editor's `data-slot` marker always come from the slot.
 */
export function slotPhoto(slots: readonly MediaSlot[], key: string, fallback?: string, fallbackMeta?: PhotoFallback) {
  const slot = photoOf(slots, key, fallback, fallbackMeta);
  const original = defaultMediaSlots.find((item) => item.key === key);
  const saved = slots.find((item) => item.key === key)?.saved;
  const image = fallback && !saved && slot.imageKey === original?.imageKey ? fallback : slotStill(slot);
  return {
    image,
    src: mediaUrl(image),
    style: { objectPosition: `${slot.focalX}% ${slot.focalY}%` } as CSSProperties,
    alt: slot.alt,
    "data-slot": slot.key,
    "data-image-key": image,
    "data-alt-mn": slot.alt.mn,
    "data-alt-en": slot.alt.en,
    "data-focal-x": String(slot.focalX),
    "data-focal-y": String(slot.focalY),
  };
}

/** src, alt, focal point and slot marker for an <img>. Slots that hold a video show their still image here. */
export function photoProps(slots: readonly MediaSlot[], key: string, locale: Locale, extra: CSSProperties = {}) {
  const slot = photoOf(slots, key);
  return {
    src: mediaUrl(slotStill(slot)),
    alt: loc(slot.alt, locale),
    style: { objectPosition: `${slot.focalX}% ${slot.focalY}%`, ...extra } as CSSProperties,
    "data-slot": slot.key,
    "data-image-key": slotStill(slot),
    "data-alt-mn": slot.alt.mn,
    "data-alt-en": slot.alt.en,
    "data-focal-x": String(slot.focalX),
    "data-focal-y": String(slot.focalY),
  };
}

/** Stable slot for an image with no page-specific slot. Reused instances of the same source intentionally share one slot. */
export function photoSlotKeyForImage(imageKey: string): string {
  let first = 2166136261;
  let second = 5381;
  for (let index = 0; index < imageKey.length; index += 1) {
    const code = imageKey.charCodeAt(index);
    first = Math.imul(first ^ code, 16777619) >>> 0;
    second = (Math.imul(second, 33) ^ code) >>> 0;
  }
  return `photo-${first.toString(36)}-${second.toString(36)}`;
}

/** Recover a media key from a local public URL, a media proxy URL, or a configured upload CDN URL. */
export function mediaKeyFromUrl(source: string, baseUrl = "https://ajet.invalid"): string | null {
  try {
    const url = new URL(source, baseUrl);
    const optimized = url.searchParams.get("url");
    if (optimized) return mediaKeyFromUrl(optimized, baseUrl);
    if (url.pathname.startsWith("/img/") && /\.(?:jpe?g|png|webp|avif)$/i.test(url.pathname)) return url.pathname;
    const uploadAt = url.pathname.lastIndexOf("/uploads/");
    if (uploadAt >= 0) return url.pathname.slice(uploadAt + 1);
    if (url.pathname.startsWith("/media/uploads/")) return url.pathname.slice("/media/".length);
  } catch {
    return null;
  }
  return null;
}
