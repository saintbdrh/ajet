// Media types, limits, and URL helpers shared by server code and the admin UI (no server-only imports here).

import { siteSlotDefaults } from "@/lib/photo-slots";

export type Localized = { mn: string; en: string };
export type MediaKind = "image" | "video";

export const MEDIA_TYPES: Record<string, { extension: string; kind: MediaKind; maxBytes: number }> = {
  "image/jpeg": { extension: "jpg", kind: "image", maxBytes: 10 * 1024 * 1024 },
  "image/png": { extension: "png", kind: "image", maxBytes: 10 * 1024 * 1024 },
  "image/webp": { extension: "webp", kind: "image", maxBytes: 10 * 1024 * 1024 },
  "video/mp4": { extension: "mp4", kind: "video", maxBytes: 50 * 1024 * 1024 },
  "video/webm": { extension: "webm", kind: "video", maxBytes: 50 * 1024 * 1024 },
};
export const MAX_VIDEO_SECONDS = 60;

/** Uploaded object keys look like uploads/<uuid>.<ext>; built-in fallbacks are /img/<file> in public/. */
export const UPLOAD_KEY_PATTERN = /^uploads\/[a-f0-9-]{36}\.(jpg|png|webp|mp4|webm)$/;
export const STATIC_IMAGE_PATTERN = /^\/img\/(?:(?:brand|ajet|design|places|partners|shop)\/)?[a-zA-Z0-9._-]+$/;

export function isVideoKey(key: string | null | undefined): boolean {
  return Boolean(key && /\.(mp4|webm)$/.test(key));
}

/** Smaller, sharper AV1 copies of shipped films. The client's hero film (December 2026) is 2560px AV1 for browsers that play it, 1920px H.264 for the rest. */
const AV1_COPIES: Record<string, string> = { "/img/ajet/ajet-hero.mp4": "/img/ajet/ajet-hero-av1.mp4" };

/** The <source> list for a film: its AV1 copy first where there is one, then the file itself. */
export function videoSources(key: string): { src: string; type: string }[] {
  const own = { src: mediaUrl(key), type: key.endsWith(".webm") ? "video/webm" : "video/mp4" };
  const av1 = AV1_COPIES[key];
  return av1 ? [{ src: av1, type: 'video/mp4; codecs="av01.0.12M.08"' }, own] : [own];
}

/** Widths of the smaller copies of the company photos in public/img/ajet (scripts/make-photo-sizes.mjs writes them). */
const PHOTO_WIDTHS = [800, 1200] as const;

/** srcset for a company photo (/img/ajet/<name>.webp): its 800 and 1200px copies and the original. Undefined for any other image. */
export function photoSrcSet(src: string, originalWidth = 1600): string | undefined {
  const match = /^\/img\/ajet\/([a-zA-Z0-9._-]+\.webp)$/.exec(src);
  if (!match) return undefined;
  return [...PHOTO_WIDTHS.map((width) => `/img/ajet/w${width}/${match[1]} ${width}w`), `${src} ${originalWidth}w`].join(", ");
}

export function mediaUrl(key: string): string {
  // Files shipped with the site (public/img, public/films) are served as they are; everything else is a bucket upload.
  if (key.startsWith("/")) return key;
  const base = process.env.NEXT_PUBLIC_MEDIA_BASE_URL?.replace(/\/$/, "");
  return base ? `${base}/${key}` : `/media/${key}`;
}

/** Checks the first bytes of a file against its declared type. */
export function matchesSignature(contentType: string, bytes: Uint8Array): boolean {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end));
  switch (contentType) {
    case "image/jpeg": return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    case "image/png": return bytes[0] === 0x89 && ascii(1, 4) === "PNG";
    case "image/webp": return ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP";
    case "video/mp4": return ascii(4, 8) === "ftyp";
    case "video/webm": return bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3;
    default: return false;
  }
}

export type MediaSlot = {
  key: string;
  /** Image or video key. For a video, posterKey holds the still image shown before playback. */
  imageKey: string;
  posterKey: string | null;
  focalX: number;
  focalY: number;
  alt: Localized;
  creditText: string;
  creditUrl: string;
  saved?: boolean;
};

const noCredit = { creditText: "", creditUrl: "" };

// The old flight-journey scenes (hero, membership, journey-01…07) were removed in December 2026: no page showed them any more.
const aboutSlotDefaults: MediaSlot[] = [
  // The About page photo: our pilot and EC145 on a helipad in Ulaanbaatar (December 2026; migration 0041 sets it where the placeholder was left).
  { key: "corporate", imageKey: "/img/ajet/ec145-ub-helipad-pilot.webp", posterKey: null, focalX: 55, focalY: 90, alt: { mn: "Улаанбаатар дахь буух талбай дээрх A-JET-ийн EC145 болон нисгэгч", en: "An A-JET EC145 and its pilot on a helipad in Ulaanbaatar" }, ...noCredit },
];

/** Every photo slot the site knows: the About photo, then the photos of each page (lib/photo-slots.ts). Saved rows for any other key
 *  (slots since removed) are ignored. */
export const defaultMediaSlots: MediaSlot[] = [...aboutSlotDefaults, ...siteSlotDefaults];

/** A still image for places that cannot play video (cards, fallbacks): the poster for videos, the image otherwise. */
export function slotStill(slot: Pick<MediaSlot, "imageKey" | "posterKey">): string {
  return isVideoKey(slot.imageKey) && slot.posterKey ? slot.posterKey : slot.imageKey;
}
