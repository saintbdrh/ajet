"use client";

import { useEffect } from "react";
import type { Locale } from "@/lib/i18n";
import { mediaUrl, slotStill, type MediaSlot } from "@/lib/media";
import { mediaKeyFromUrl, photoSlotKeyForImage } from "@/lib/photos";
import { loc } from "@/lib/zh";

type Props = { slots: readonly MediaSlot[]; locale: Locale };

/** Applies saved live-editor slots to page images whose markup does not use a fixed photo slot. */
export default function MediaSlotOverrides({ slots, locale }: Props) {
  useEffect(() => {
    const saved = new Map(slots.filter((slot) => slot.saved).map((slot) => [slot.key, slot]));
    if (!saved.size) return;

    const apply = () => {
      for (const element of document.querySelectorAll<HTMLImageElement | HTMLVideoElement>("img, video")) {
        if (element.closest("[data-ajet-ui]")) continue;
        const existingKey = element.getAttribute("data-slot");
        const source = element instanceof HTMLVideoElement ? element.getAttribute("poster") : element.getAttribute("src");
        const imageKey = source ? mediaKeyFromUrl(source, window.location.origin) : null;
        const key = existingKey ?? (imageKey ? photoSlotKeyForImage(imageKey) : null);
        const slot = key ? saved.get(key) : undefined;
        if (!slot) continue;

        element.setAttribute("data-slot", slot.key);
        element.setAttribute("data-image-key", slotStill(slot));
        element.setAttribute("data-alt-mn", slot.alt.mn);
        element.setAttribute("data-alt-en", slot.alt.en);
        element.setAttribute("data-focal-x", String(slot.focalX));
        element.setAttribute("data-focal-y", String(slot.focalY));
        if (element instanceof HTMLImageElement) {
          element.src = mediaUrl(slotStill(slot));
          element.removeAttribute("srcset");
          element.alt = loc(slot.alt, locale);
        } else {
          element.poster = mediaUrl(slotStill(slot));
        }
        element.style.objectPosition = `${slot.focalX}% ${slot.focalY}%`;
      }
    };

    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [slots, locale]);

  return null;
}
