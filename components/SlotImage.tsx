import type { ImgHTMLAttributes } from "react";
import type { Locale } from "@/lib/i18n";
import type { MediaSlot } from "@/lib/media";
import { photoProps } from "@/lib/photos";

/**
 * An <img> that shows an editable photo slot (lib/photo-slots.ts): its photo, description and focal point come from
 * the slot, and `data-slot` lets the on-site editor replace it. `alt` can be given to override the slot's description.
 */
export default function SlotImage({ slots, slot, locale, alt, style, ...rest }: {
  slots: readonly MediaSlot[]; slot: string; locale: Locale; alt?: string;
} & Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "alt">) {
  const photo = photoProps(slots, slot, locale, style);
  return <img {...rest} src={photo.src} alt={alt ?? photo.alt} style={photo.style} data-slot={photo["data-slot"]}
    data-image-key={photo["data-image-key"]} data-alt-mn={photo["data-alt-mn"]} data-alt-en={photo["data-alt-en"]}
    data-focal-x={photo["data-focal-x"]} data-focal-y={photo["data-focal-y"]} />;
}
