import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.48.1";

// Insert endpoint for the edge request collector (2026-12-12).
// The Netlify edge function (netlify/edge-functions/request-hit.ts)
// posts one shaped hit per document request; this function is the
// only writer of public.request_hits. verify_jwt=false because the
// caller is an edge function, not a user — the shared secret header
// (LOG_REQUEST_HIT_SECRET, set on both sides) is the credential.
// The payload is re-validated here so a forged or malformed post
// cannot put asset paths or unbounded strings into the table.

const MAX_PATH = 1024;
const MAX_USER_AGENT = 512;
const MAX_REFERER = 1024;
const DOCUMENT_EXTENSIONS = [".pdf", ".doc", ".docx", ".epub"];

const extensionOf = (pathname: string): string => {
  const last = pathname.slice(pathname.lastIndexOf("/") + 1);
  const dot = last.lastIndexOf(".");
  return dot > 0 ? last.slice(dot).toLowerCase() : "";
};

const isCountablePath = (pathname: unknown): pathname is string => {
  if (typeof pathname !== "string") return false;
  if (!pathname.startsWith("/") || pathname.length > MAX_PATH) return false;
  if (pathname.startsWith("/assets/") || pathname.startsWith("/ingest/")) return false;
  const ext = extensionOf(pathname);
  return !ext || DOCUMENT_EXTENSIONS.includes(ext);
};

const cap = (value: unknown, max: number): string | null => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : null;
};

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

serve(async (req: Request): Promise<Response> => {
  const secret = Deno.env.get("LOG_REQUEST_HIT_SECRET") || "";
  if (!secret || req.headers.get("x-hit-secret") !== secret) {
    return json({ ok: false, error: "unauthorized" }, 401);
  }
  try {
    const data = await req.json().catch(() => null);
    if (!data || !isCountablePath(data.path)) {
      return json({ ok: false, error: "not a countable hit" });
    }
    const countryRaw = typeof data.country === "string"
      ? data.country.trim().toUpperCase()
      : "";
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") || "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "",
    );
    const { error } = await supabase.from("request_hits").insert({
      path: data.path,
      user_agent: cap(data.user_agent, MAX_USER_AGENT),
      referer: cap(data.referer, MAX_REFERER),
      country: /^[A-Z]{2}$/.test(countryRaw) ? countryRaw : null,
    });
    if (error) {
      console.error("log-request-hit insert failed:", error.message);
      return json({ ok: false, error: "insert failed" });
    }
    return json({ ok: true });
  } catch (err) {
    console.error("log-request-hit failed:", err);
    return json({ ok: false, error: "failed" });
  }
});
