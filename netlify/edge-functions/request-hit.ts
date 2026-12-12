// Edge request collector (2026-12-12): one row in public.request_hits
// per document request, written through the log-request-hit Supabase
// function. This replaces Netlify log counting, which the Free plan
// gates — the table is our only record of JS-invisible traffic
// (AI crawlers, direct PDF fetchers).
//
// The insert is fire-and-forget via context.waitUntil and every error
// is swallowed: collection must never block or break a page response.
// The shared secret lives in the LOG_REQUEST_HIT_SECRET env var
// (Netlify site env + Supabase function secret); without it the
// collector simply stays off.

import { shapeHit } from "../../src/lib/analytics/hit-shape.ts";

const LOG_HIT_URL =
  "https://llxzstqejdrplmxdjxlu.supabase.co/functions/v1/log-request-hit";

export default async (request: Request, context: {
  geo?: { country?: { code?: string } };
  waitUntil: (promise: Promise<unknown>) => void;
  next: () => Promise<Response>;
}) => {
  try {
    const hit = shapeHit({
      method: request.method,
      url: request.url,
      userAgent: request.headers.get("user-agent"),
      referer: request.headers.get("referer"),
      country: context.geo?.country?.code ?? null,
    });
    const secret = Deno.env.get("LOG_REQUEST_HIT_SECRET");
    if (hit && secret) {
      context.waitUntil(
        fetch(LOG_HIT_URL, {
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
    // Collection is best-effort by design; the page is not.
  }
  return context.next();
};

export const config = { path: "/*" };
