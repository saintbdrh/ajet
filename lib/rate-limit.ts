import { createHash } from "node:crypto";
import type { Database } from "@/lib/db";
import type { Settings } from "@/lib/env";

/**
 * The visitor's address, from the header the hosting puts in front of the app:
 * Cloudflare (and Cloudflare Tunnel) sets cf-connecting-ip; behind another reverse proxy set
 * CLIENT_IP_HEADER (for example x-real-ip). Only a header the proxy overwrites can be trusted.
 * For x-forwarded-for the last entry is used: it is the one your own proxy appended.
 */
export function clientIp(request: Request, settings: Pick<Settings, "CLIENT_IP_HEADER">): string {
  const header = (settings.CLIENT_IP_HEADER || "cf-connecting-ip").toLowerCase();
  const raw = request.headers.get(header);
  const value = header === "x-forwarded-for" ? raw?.split(",").at(-1) : raw;
  const fromDev = process.env.NODE_ENV === "development" ? request.headers.get("x-forwarded-for")?.split(",")[0] : null;
  return (value ?? fromDev ?? "unknown").trim() || "unknown";
}

// Fallback when the database is not reachable: per process, best effort.
const memory = new Map<string, { windowStart: number; hits: number }>();
function memoryHit(id: string, windowMs: number): number {
  const now = Date.now();
  const windowStart = now - (now % windowMs);
  if (memory.size > 10_000) for (const [key, entry] of memory) if (entry.windowStart < windowStart) memory.delete(key);
  const entry = memory.get(id);
  const hits = entry && entry.windowStart === windowStart ? entry.hits + 1 : 1;
  memory.set(id, { windowStart, hits });
  return hits;
}

/**
 * Counts one request for `bucket` from `ip` and says whether it is over `limit` per `windowSeconds`.
 * Shared across all app instances through Postgres (rate_limits, migration 0008); addresses are
 * stored only as hashes. Falls back to a per-process count if the database is unavailable.
 */
export async function rateLimited(db: Database | null, bucket: string, ip: string, limit: number, windowSeconds: number): Promise<boolean> {
  const key = createHash("sha256").update(`${bucket}:${ip}`).digest("hex");
  if (db) {
    try {
      const row = await db.prepare(
        `INSERT INTO rate_limits (bucket, key, window_start, hits)
         VALUES (?, ?, to_timestamp(floor(extract(epoch FROM now()) / ?) * ?), 1)
         ON CONFLICT (bucket, key, window_start) DO UPDATE SET hits = rate_limits.hits + 1
         RETURNING hits`,
      ).bind(bucket, key, windowSeconds, windowSeconds).first<{ hits: number }>();
      if (Math.random() < 0.02) {
        await db.prepare("DELETE FROM rate_limits WHERE window_start < now() - interval '1 day'").run();
      }
      return (row?.hits ?? 1) > limit;
    } catch (error) {
      console.error("[rate-limit] Falling back to the in-process limit.", error);
    }
  }
  return memoryHit(`${bucket}:${key}`, windowSeconds * 1000) > limit;
}
