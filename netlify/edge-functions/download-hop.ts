// Download hop (2026-12-22): PDF links the site emits point at
// /dl/<document-id>/<bucket>/<path> instead of the raw Supabase
// storage URL. This function logs one download_events row through
// the log-download-hit Supabase function, then 302-redirects to the
// file. Downloads stay public and free — the hop only counts.
//
// Logging is fire-and-forget via context.waitUntil and every error
// is swallowed: counting must never block or break a download. The
// redirect is built from the path alone, so even with logging fully
// off (no secret, malformed payload) the visitor still gets the
// file. Declared-bot user agents are redirected but not logged
// (see shapeDownloadHit).

import {
  parseDownloadHopPath,
  shapeDownloadHit,
} from "../../src/lib/analytics/download-hop.ts";

const STORAGE_BASE =
  "https://llxzstqejdrplmxdjxlu.supabase.co/storage/v1/object/public/";
const LOG_DOWNLOAD_URL =
  "https://llxzstqejdrplmxdjxlu.supabase.co/functions/v1/log-download-hit";

export default async (request: Request, context: {
  waitUntil: (promise: Promise<unknown>) => void;
}) => {
  const url = new URL(request.url);
  const parts = parseDownloadHopPath(url.pathname);
  if (!parts) {
    return new Response("Not found", { status: 404 });
  }
  try {
    const hit = shapeDownloadHit({
      url: request.url,
      userAgent: request.headers.get("user-agent"),
      referer: request.headers.get("referer"),
    });
    const secret = Deno.env.get("LOG_REQUEST_HIT_SECRET");
    if (hit && secret) {
      context.waitUntil(
        fetch(LOG_DOWNLOAD_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-hit-secret": secret,
          },
          body: JSON.stringify(hit),
        }).catch(() => undefined),
      );
    }
  } catch {
    // Counting is best-effort by design; the download is not.
  }
  return new Response(null, {
    status: 302,
    headers: {
      Location: STORAGE_BASE + parts.storagePath,
      "Cache-Control": "no-store",
    },
  });
};

export const config = { path: "/dl/*" };
