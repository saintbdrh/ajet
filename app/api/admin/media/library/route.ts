import { NextResponse } from "next/server";
import { isAdminResponse, requireAdmin } from "@/lib/admin-api";
import { apiRoute } from "@/lib/api-route";
import { getDatabase } from "@/lib/db";

// The media library (owners and content editors): every finished upload, newest first, with where it is used — photo slots
// (as the photo or a video's poster), aircraft and destinations. Read-only; uploading goes through POST /api/admin/media.
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0" };

type Row = {
  id: string; key: string; kind: "image" | "video"; mime: string; size_bytes: number; width: number | null; height: number | null;
  duration_ms: number | null; uploaded_by: string; created_at: string; used_in: Array<{ type: string; ref: string; name: string }> | null;
};

export const GET = apiRoute("admin-media-library", async (request: Request) => {
  const authorization = await requireAdmin(request, ["content_editor"]);
  if (isAdminResponse(authorization)) return authorization;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ ok: false, error: "Database is unavailable." }, { status: 503, headers: privateHeaders });
  const rows = await db.prepare(
    `SELECT m.id, m.key, m.kind, m.mime, m.size_bytes, m.width, m.height, m.duration_ms, m.uploaded_by, m.created_at,
       (SELECT jsonb_agg(u) FROM (
          SELECT 'slot' AS type, s.slot_key AS ref, s.slot_key AS name FROM media_slots s WHERE s.image_key = m.key OR s.poster_key = m.key
          UNION ALL SELECT 'aircraft', a.id::text, a.name FROM aircraft a WHERE a.image_key = m.key
          UNION ALL SELECT 'destination', d.id::text, d.name_en FROM destinations d WHERE d.image_key = m.key
        ) u) AS used_in
     FROM media_assets m WHERE m.status = 'ready' ORDER BY m.created_at DESC LIMIT 500`,
  ).all<Row>();
  const items = rows.results.map((row) => ({
    id: row.id, key: row.key, kind: row.kind, mime: row.mime, sizeBytes: Number(row.size_bytes), width: row.width, height: row.height,
    durationMs: row.duration_ms, uploadedBy: row.uploaded_by, createdAt: row.created_at, usedIn: row.used_in ?? [],
  }));
  return NextResponse.json({ ok: true, items }, { headers: privateHeaders });
});
