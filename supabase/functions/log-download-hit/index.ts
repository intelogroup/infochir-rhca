import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.48.1";

// Insert endpoint for the download hop (2026-12-22).
// The Netlify edge function (netlify/edge-functions/download-hop.ts)
// posts one shaped hit per /dl/ request; this function is the only
// writer of hop rows in public.download_events. verify_jwt=false
// because the caller is an edge function, not a user — the shared
// secret header (LOG_REQUEST_HIT_SECRET, the same one the request
// collector uses, set on both sides) is the credential. The payload
// is re-validated here so a forged or malformed post cannot put
// arbitrary rows into the table.

const MAX_FILE_NAME = 255;
const MAX_USER_AGENT = 512;
const MAX_REFERRER = 1024;
const DOCUMENT_TYPES = new Set(["igm", "rhca", "article"]);
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
    if (
      !data ||
      typeof data.document_id !== "string" ||
      !UUID_RE.test(data.document_id) ||
      !DOCUMENT_TYPES.has(data.document_type) ||
      typeof data.file_name !== "string" ||
      !data.file_name.trim()
    ) {
      return json({ ok: false, error: "not a valid download hit" });
    }
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") || "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "",
    );
    const { error } = await supabase.from("download_events").insert({
      document_id: data.document_id,
      document_type: data.document_type,
      file_name: data.file_name.trim().slice(0, MAX_FILE_NAME),
      status: "success",
      user_agent: cap(data.user_agent, MAX_USER_AGENT),
      referrer: cap(data.referrer, MAX_REFERRER),
    });
    if (error) {
      console.error("log-download-hit insert failed:", error.message);
      return json({ ok: false, error: "insert failed" });
    }
    return json({ ok: true });
  } catch (err) {
    console.error("log-download-hit failed:", err);
    return json({ ok: false, error: "failed" });
  }
});
