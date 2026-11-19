// Browser-only helpers for putting a photo into object storage.
//
// Extracted from components/ImagePicker.tsx so the on-site editor can offer the same "replace this
// photo" flow without importing the admin-only stylesheet. Everything here runs in the browser:
// images are resized and re-encoded to WebP before upload, then sent straight to storage with a
// presigned URL and verified by the server afterwards (/api/admin/media).
import { MAX_VIDEO_SECONDS, MEDIA_TYPES } from "@/lib/media";

export type UploadMeta = { width: number | null; height: number | null; durationMs: number | null };

export const imageTypes = ["image/jpeg", "image/png", "image/webp"];
export const videoTypes = ["video/mp4", "video/webm"];

async function canvasToWebp(canvas: HTMLCanvasElement, name: string): Promise<File> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.82));
  if (!blob) throw new Error("preparePhotoFailed");
  return new File([blob], `${name}.webp`, { type: "image/webp" });
}

function scaledCanvas(width: number, height: number, maxSide: number) {
  const ratio = Math.min(1, maxSide / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * ratio));
  canvas.height = Math.max(1, Math.round(height * ratio));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("imageProcessingUnavailable");
  return { canvas, context };
}

/** Re-encodes a chosen photo as WebP, at most 2400 px on the long side. */
export async function optimizedImage(file: File): Promise<{ file: File; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const { canvas, context } = scaledCanvas(bitmap.width, bitmap.height, 2400);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return { file: await canvasToWebp(canvas, file.name.replace(/\.[^.]+$/, "")), width: canvas.width, height: canvas.height };
}

/** Reads a video's size and duration, and captures a frame as a WebP poster. */
export async function inspectVideo(file: File): Promise<{ poster: File; width: number; height: number; durationMs: number }> {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadeddata = () => resolve();
      video.onerror = () => reject(new Error("videoUnreadable"));
      video.src = url;
    });
    const durationMs = Math.round(video.duration * 1000);
    await new Promise<void>((resolve) => {
      video.onseeked = () => resolve();
      video.currentTime = Math.min(1, video.duration / 2);
    });
    const { canvas, context } = scaledCanvas(video.videoWidth, video.videoHeight, 1920);
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const poster = await canvasToWebp(canvas, `${file.name.replace(/\.[^.]+$/, "")}-poster`);
    return { poster, width: video.videoWidth, height: video.videoHeight, durationMs };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function postMedia<T>(body: unknown): Promise<T> {
  const response = await fetch("/api/admin/media", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json() as { ok: boolean; error?: string } & T;
  if (!response.ok || !data.ok) throw new Error(data.error ?? "uploadFailed");
  return data;
}

/** Uploads straight to object storage with a presigned URL, then asks the server to verify the stored file. */
export async function uploadFile(file: File, meta: UploadMeta): Promise<string> {
  const started = await postMedia<{ id: string; uploadUrl: string; uploadHeaders: Record<string, string> }>({
    action: "start", contentType: file.type, size: file.size, ...meta,
  });
  const put = await fetch(started.uploadUrl, { method: "PUT", headers: started.uploadHeaders, body: file });
  if (!put.ok) throw new Error("uploadFailed");
  const completed = await postMedia<{ key: string }>({ action: "complete", id: started.id });
  return completed.key;
}

/** The limits the media route enforces, so the picker can refuse locally before uploading. */
export { MAX_VIDEO_SECONDS, MEDIA_TYPES };
