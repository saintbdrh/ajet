// Reading a photo slot where a page shows it (browser-safe).
//
//   const slots = await getMediaSlots();
//   <img {...photoProps(slots, "home-hero", locale)} width="2400" height="1614" />
//
// `data-slot` is how the on-site editor knows which slot an <img> shows, even when two slots start with the
// same file. Visitors get the same markup plus that one attribute.
import type { CSSProperties } from "react";
import type { Locale } from "@/lib/i18n";
import { defaultMediaSlots, mediaUrl, slotStill, type MediaSlot } from "@/lib/media";

/** The fleet gallery's photo slots, in the order they are shown (Fleet page and the home Fleet section). */
export const fleetGallerySlots = [
  "fleet-gallery-1", "fleet-gallery-2", "fleet-gallery-3", "fleet-gallery-4", "fleet-gallery-5",
  "fleet-gallery-6", "fleet-gallery-7", "fleet-gallery-8", "fleet-gallery-9",
] as const;

/** The saved slot, else the built-in one. An unknown key is a coding mistake and fails loudly. */
export function photoOf(slots: readonly MediaSlot[], key: string): MediaSlot {
  const found = slots.find((slot) => slot.key === key) ?? defaultMediaSlots.find((slot) => slot.key === key);
  if (!found) throw new Error(`Unknown photo slot "${key}". Add it to lib/photo-slots.ts.`);
  return found;
}

/** src, alt, focal point and slot marker for an <img>. Slots that hold a video show their still image here. */
export function photoProps(slots: readonly MediaSlot[], key: string, locale: Locale, extra: CSSProperties = {}) {
  const slot = photoOf(slots, key);
  return {
    src: mediaUrl(slotStill(slot)),
    alt: slot.alt[locale],
    style: { objectPosition: `${slot.focalX}% ${slot.focalY}%`, ...extra } as CSSProperties,
    "data-slot": slot.key,
  };
}
