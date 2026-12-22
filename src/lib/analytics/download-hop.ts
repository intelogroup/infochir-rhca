/**
 * Download hop for PDF links (2026-12-22).
 *
 * Article PDFs live on public Supabase storage URLs. The site's
 * download buttons track themselves, but a PDF opened through a raw
 * link — a search result, a shared URL, another page — never touches
 * the site, so it was invisible to download_events and the homepage
 * Téléchargements card understated reality (Jim's question,
 * 2026-12-22).
 *
 * The hop closes that gap without closing downloads: links the site
 * emits go to /dl/<document-id>/<bucket>/<path> on info-chir.org.
 * The Netlify edge function (netlify/edge-functions/download-hop.ts)
 * logs one download_events row through the log-download-hit Supabase
 * function, then 302-redirects to the file. Downloads stay public
 * and free; the hop is one invisible redirect. Links already shared
 * in the wild still bypass it — accepted, nothing can retroactively
 * intercept a URL someone already holds.
 *
 * Pure and runtime-agnostic, mirroring hit-shape.ts: the same code
 * builds URLs in the browser, shapes hits at the edge, and unit-tests
 * under bun.
 */

/** Path segment of every public storage object URL. */
const STORAGE_PUBLIC_MARKER = "/storage/v1/object/public/";

/** Storage bucket -> download_events.document_type. Buckets not in
 * this map are not article PDFs and are never hopped. */
export const DOWNLOAD_BUCKET_TYPES: Record<string, string> = {
  "igm-pdfs": "igm",
  "rhca-pdfs": "rhca",
  "indexmedicuspdf": "article",
  "atlas-pdfs": "article",
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUuid = (value: unknown): value is string =>
  typeof value === "string" && UUID_RE.test(value);

const MAX_FILE_NAME = 255;
const MAX_USER_AGENT = 512;
const MAX_REFERRER = 1024;

/**
 * Rewrite a public storage PDF URL into its /dl/ hop URL for the
 * given document. Returns the input unchanged whenever the hop does
 * not apply (not a storage URL, unknown bucket, no file path, or a
 * non-uuid document id) — a link must never break because tracking
 * could not describe it.
 */
export const buildDownloadHopUrl = (
  pdfUrl: string | null | undefined,
  documentId: string | null | undefined,
): string => {
  if (!pdfUrl || !isUuid(documentId)) return pdfUrl ?? "";
  let pathname: string;
  try {
    pathname = new URL(pdfUrl).pathname;
  } catch {
    return pdfUrl;
  }
  const markerAt = pathname.indexOf(STORAGE_PUBLIC_MARKER);
  if (markerAt < 0) return pdfUrl;
  const rest = pathname.slice(markerAt + STORAGE_PUBLIC_MARKER.length);
  const segments = rest.split("/").filter(Boolean);
  if (segments.length < 2) return pdfUrl;
  if (!(segments[0] in DOWNLOAD_BUCKET_TYPES)) return pdfUrl;
  return `/dl/${documentId}/${segments.join("/")}`;
};

export interface DownloadHopParts {
  documentId: string;
  documentType: string;
  /** Storage path after /object/public/, still URL-encoded. */
  storagePath: string;
  fileName: string;
}

/**
 * Parse a /dl/<uuid>/<bucket>/<path...> pathname back into its
 * parts, or null when the path is not a well-formed hop. The
 * storage path is kept URL-encoded so the edge can rebuild the
 * exact storage URL; only the display file name is decoded.
 */
export const parseDownloadHopPath = (
  pathname: string,
): DownloadHopParts | null => {
  if (!pathname || !pathname.startsWith("/dl/")) return null;
  const segments = pathname.slice(4).split("/").filter(Boolean);
  if (segments.length < 3) return null;
  const [documentId, bucket, ...rest] = segments;
  if (!isUuid(documentId)) return null;
  const documentType = DOWNLOAD_BUCKET_TYPES[bucket];
  if (!documentType || rest.length < 1) return null;
  const rawName = rest[rest.length - 1];
  let fileName = rawName;
  try {
    fileName = decodeURIComponent(rawName);
  } catch {
    // Keep the raw segment; a malformed escape is not fatal.
  }
  return {
    documentId,
    documentType,
    storagePath: [bucket, ...rest].join("/"),
    fileName: fileName.slice(0, MAX_FILE_NAME),
  };
};

/**
 * Declared automation (crawlers, link unfurlers) is not a reader
 * downloading: the hop still redirects it to the file, but the hit
 * is not logged. Mirrors the declared-bot class in the observability
 * classifier — "bot" alone covers the named crawlers (GPTBot,
 * Googlebot, Bingbot, ...); the rest are preview fetchers.
 */
const DECLARED_BOT_UA =
  /bot|crawler|spider|slurp|headless|preview|facebookexternalhit|whatsapp|telegram|discord/i;

export const isDeclaredBotUa = (userAgent: string | null | undefined): boolean =>
  !!userAgent && DECLARED_BOT_UA.test(userAgent);

export interface DownloadHit {
  document_id: string;
  document_type: string;
  file_name: string;
  user_agent: string | null;
  referrer: string | null;
}

const cap = (value: string | null | undefined, max: number): string | null => {
  if (value == null) return null;
  const trimmed = String(value).trim();
  return trimmed ? trimmed.slice(0, max) : null;
};

/**
 * Shape one hop request into the download_events row payload posted
 * to log-download-hit, or null when the hit must not be logged
 * (malformed path or declared-bot user agent). Never throws.
 */
export const shapeDownloadHit = (raw: {
  url: string;
  userAgent?: string | null;
  referer?: string | null;
}): DownloadHit | null => {
  try {
    let pathname: string;
    try {
      pathname = new URL(raw.url).pathname;
    } catch {
      pathname = (raw.url || "").split(/[?#]/)[0];
    }
    const parts = parseDownloadHopPath(pathname);
    if (!parts) return null;
    if (isDeclaredBotUa(raw.userAgent)) return null;
    return {
      document_id: parts.documentId,
      document_type: parts.documentType,
      file_name: parts.fileName,
      user_agent: cap(raw.userAgent, MAX_USER_AGENT),
      referrer: cap(raw.referer, MAX_REFERRER),
    };
  } catch {
    return null;
  }
};
