"use client";

import { useEffect, useRef, useState } from "react";
import { adminText } from "@/lib/admin-dictionary";
import type { TextLocale } from "@/lib/i18n";
import { isVideoKey, mediaUrl } from "@/lib/media";
import { MAX_VIDEO_SECONDS, MEDIA_TYPES, imageTypes, inspectVideo, optimizedImage, uploadFile, videoTypes } from "@/lib/media-upload";

type Value = { imageKey: string | null; posterKey: string | null; focalX: number; focalY: number; altMn: string; altEn: string };
type Props = Omit<Value, "posterKey"> & {
  locale: TextLocale;
  posterKey?: string | null;
  onChange: (value: Value) => void;
  /** Accept MP4/WebM videos as well as images (photo slots only). */
  allowVideo?: boolean;
  wide?: boolean;
  aspectRatio?: number;
  /** No description fields: the caller writes the text alternative itself (a logo is described by the partner's name). */
  noAlt?: boolean;
};

export default function ImagePicker({
  locale, imageKey, posterKey = null, focalX, focalY, altMn, altEn, onChange, allowVideo = false, wide = false, aspectRatio = 16 / 9, noAlt = false,
}: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<{ url: string; video: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [small, setSmall] = useState(false);
  const [wrongOrientation, setWrongOrientation] = useState(false);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview.url);
  }, [preview]);

  const value = { imageKey, posterKey, focalX, focalY, altMn, altEn };

  function showPreview(file: File, video: boolean, width: number, height: number) {
    setSmall(Math.min(width, height) < 700);
    setWrongOrientation(Math.abs((width / height) / aspectRatio - 1) > 0.3);
    setPreview({ url: URL.createObjectURL(file), video });
  }

  async function choose(file?: File) {
    if (!file) return;
    setError("");
    const isVideo = allowVideo && videoTypes.includes(file.type);
    if (!isVideo && !imageTypes.includes(file.type)) {
      setError(adminText(locale, allowVideo ? "uploadTypeErrorVideo" : "uploadTypeError"));
      return;
    }
    if (isVideo && file.size > MEDIA_TYPES[file.type].maxBytes) {
      setError(adminText(locale, "videoTooLarge"));
      return;
    }
    setBusy(true);
    try {
      if (isVideo) {
        const video = await inspectVideo(file);
        if (video.durationMs > MAX_VIDEO_SECONDS * 1000) {
          setError(adminText(locale, "videoTooLong"));
          return;
        }
        showPreview(file, true, video.width, video.height);
        const [videoKey, newPosterKey] = await Promise.all([
          uploadFile(file, { width: video.width, height: video.height, durationMs: video.durationMs }),
          uploadFile(video.poster, { width: null, height: null, durationMs: null }),
        ]);
        onChange({ ...value, imageKey: videoKey, posterKey: newPosterKey });
      } else {
        const optimized = await optimizedImage(file);
        showPreview(optimized.file, false, optimized.width, optimized.height);
        const key = await uploadFile(optimized.file, { width: optimized.width, height: optimized.height, durationMs: null });
        onChange({ ...value, imageKey: key, posterKey: null });
      }
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "";
      setError(message === "imageProcessingUnavailable" || message === "preparePhotoFailed" || message === "videoUnreadable"
        ? adminText(locale, message)
        : adminText(locale, "uploadFailed"));
    } finally {
      setBusy(false);
    }
  }

  const showingVideo = preview ? preview.video : isVideoKey(imageKey);
  const src = preview?.url ?? (imageKey ? mediaUrl(imageKey) : "");
  const poster = !preview && posterKey ? mediaUrl(posterKey) : undefined;
  return (
    <div className="image-picker">
      <button type="button" className={`image-picker-preview${wide ? " wide" : ""}`} onPointerUp={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const x = Math.round(((event.clientX - rect.left) / rect.width) * 100);
        const y = Math.round(((event.clientY - rect.top) / rect.height) * 100);
        onChange({ ...value, focalX: Math.max(0, Math.min(100, x)), focalY: Math.max(0, Math.min(100, y)) });
      }} onKeyDown={(event) => {
        const step = event.shiftKey ? 10 : 1;
        let nextX = focalX;
        let nextY = focalY;
        if (event.key === "ArrowLeft") nextX = Math.max(0, focalX - step);
        else if (event.key === "ArrowRight") nextX = Math.min(100, focalX + step);
        else if (event.key === "ArrowUp") nextY = Math.max(0, focalY - step);
        else if (event.key === "ArrowDown") nextY = Math.min(100, focalY + step);
        else return;
        event.preventDefault();
        onChange({ ...value, focalX: nextX, focalY: nextY });
      }} aria-label={adminText(locale, "focalHelp")}>
        {src
          ? showingVideo
            ? <video src={src} poster={poster} muted loop autoPlay playsInline style={{ objectPosition: `${focalX}% ${focalY}%` }} />
            : <img src={src} alt="" style={{ objectPosition: `${focalX}% ${focalY}%` }} />
          : <span>{adminText(locale, allowVideo ? "chooseMedia" : "choosePhoto")}</span>}
        <i style={{ left: `${focalX}%`, top: `${focalY}%` }} aria-hidden="true" />
      </button>
      <p className="image-picker-help">{adminText(locale, "focalHelp")}</p>
      {allowVideo && <p className="image-picker-help">{adminText(locale, "videoHelp")}</p>}
      {small && <p className="image-picker-warning" role="status">{adminText(locale, "photoQualityWarning")}</p>}
      {wrongOrientation && <p className="image-picker-warning" role="status">{adminText(locale, "photoOrientationWarning")}</p>}
      <input ref={input} hidden type="file" accept={[...imageTypes, ...(allowVideo ? videoTypes : [])].join(",")} onChange={(event) => void choose(event.currentTarget.files?.[0])} />
      <button type="button" className="btn ghost image-picker-button" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? adminText(locale, "uploading") : imageKey ? adminText(locale, allowVideo ? "changeMedia" : "changePhoto") : adminText(locale, allowVideo ? "chooseMedia" : "choosePhoto")}
      </button>
      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {!noAlt && <div className="admin-two image-picker-alt">
        <label>{adminText(locale, "altMn")}<input required maxLength={300} value={altMn} onChange={(event) => onChange({ ...value, altMn: event.target.value })} /></label>
        <label>{adminText(locale, "altEn")}<input required maxLength={300} value={altEn} onChange={(event) => onChange({ ...value, altEn: event.target.value })} /></label>
      </div>}
    </div>
  );
}
