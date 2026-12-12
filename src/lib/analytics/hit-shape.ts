/**
 * Hit shaping for the edge request collector (2026-12-12).
 *
 * The Netlify edge function (netlify/edge-functions/request-hit.ts)
 * imports this module to decide which requests count as document hits
 * and to normalize them before they are posted to the log-request-hit
 * Supabase function, which writes public.request_hits. Pure and
 * runtime-agnostic — no browser, Deno, or Node APIs — so the same code
 * bundles at the edge and unit-tests under bun, mirroring the
 * page-view.ts isolation pattern.
 *
 * Why this exists: Netlify's own log counting is gated behind paid
 * plans, so we collect at our own edge. The table is the only record
 * of JS-invisible traffic (AI crawlers, direct PDF fetchers) — the
 * digest reads it as server-side requests, never as JS sessions.
 */

export interface RawHit {
  method: string;
  /** Full request URL or a bare pathname. */
  url: string;
  userAgent?: string | null;
  referer?: string | null;
  /** Netlify geo country code, when the edge provides one. */
  country?: string | null;
}

export interface ShapedHit {
  path: string;
  user_agent: string | null;
  referer: string | null;
  country: string | null;
}

/** Extensions that make a path a document rather than a page route. */
export const DOCUMENT_EXTENSIONS = new Set([
  ".pdf",
  ".doc",
  ".docx",
  ".epub",
]);

/** Extensions that are always static assets, never documents. */
export const ASSET_EXTENSIONS = new Set([
  ".js", ".mjs", ".css", ".map", ".json", ".xml", ".txt",
  ".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp", ".avif", ".ico",
  ".woff", ".woff2", ".ttf", ".eot", ".otf",
  ".mp4", ".webm", ".mp3", ".wav", ".ogg",
  ".webmanifest", ".wasm",
]);

/** Path prefixes that are plumbing, never content. */
const EXCLUDED_PREFIXES = ["/assets/", "/lovable-uploads/", "/ingest/", "/.netlify/"];

/** Exact paths that are plumbing, never content. */
const EXCLUDED_PATHS = new Set([
  "/sw.js",
  "/favicon.ico",
  "/robots.txt",
  "/sitemap.xml",
  "/manifest.webmanifest",
]);

const MAX_PATH = 1024;
const MAX_USER_AGENT = 512;
const MAX_REFERER = 1024;

/** Bare pathname from a full URL or an already-bare path. Query strings
 * are dropped on purpose: they can carry tokens and PII, and the digest
 * only ever groups by path. */
export const pathnameOf = (url: string): string => {
  try {
    return new URL(url).pathname;
  } catch {
    return (url || "").split(/[?#]/)[0];
  }
};

const extensionOf = (pathname: string): string => {
  const last = pathname.slice(pathname.lastIndexOf("/") + 1);
  const dot = last.lastIndexOf(".");
  return dot > 0 ? last.slice(dot).toLowerCase() : "";
};

/**
 * Does this pathname count as a document hit? Page routes (no
 * extension) and document files (.pdf & friends) count; static assets
 * and plumbing paths never do.
 */
export const isCountablePath = (pathname: string): boolean => {
  if (!pathname || !pathname.startsWith("/")) return false;
  if (EXCLUDED_PATHS.has(pathname)) return false;
  if (EXCLUDED_PREFIXES.some((p) => pathname.startsWith(p))) return false;
  const ext = extensionOf(pathname);
  if (!ext) return true;
  if (DOCUMENT_EXTENSIONS.has(ext)) return true;
  return false; // any other extension is an asset or plumbing
};

/** Only safe/read methods count; form posts and API writes are not
 * page or document reads. */
export const isCountableMethod = (method: string): boolean =>
  method === "GET" || method === "HEAD";

const truncate = (value: string | null | undefined, max: number): string | null => {
  if (value == null) return null;
  const trimmed = String(value).trim();
  if (!trimmed) return null;
  return trimmed.slice(0, max);
};

const normalizeCountry = (country: string | null | undefined): string | null => {
  if (!country) return null;
  const code = String(country).trim().toUpperCase();
  return /^[A-Z]{2}$/.test(code) ? code : null;
};

/**
 * Normalize one raw request into the row shape for public.request_hits,
 * or null when the request is not a countable document hit. Never
 * throws: hostile input degrades to null fields, not an exception.
 */
export const shapeHit = (raw: RawHit): ShapedHit | null => {
  try {
    if (!raw || !isCountableMethod(String(raw.method || ""))) return null;
    const path = pathnameOf(String(raw.url || ""));
    if (!isCountablePath(path)) return null;
    return {
      path: path.slice(0, MAX_PATH),
      user_agent: truncate(raw.userAgent, MAX_USER_AGENT),
      referer: truncate(raw.referer, MAX_REFERER),
      country: normalizeCountry(raw.country),
    };
  } catch {
    return null;
  }
};
