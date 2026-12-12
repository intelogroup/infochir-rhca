import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.48.1";
import { corsHeaders, handleCors } from "../_shared/cors.ts";
import { requireAdmin, denyResponse } from "../_shared/require-admin.ts";
import { createSuccessResponse, createErrorResponse } from "../_shared/error-logger.ts";

// Admin-only read model for public.adhesion_submissions.
//
// The table is service-role only (RLS), so the browser can never count or
// list filings directly — the Vue d'ensemble tile used to degrade to "—".
// This function is the single narrow door: the caller must hold the admin
// role (same check as useAdminAuth / _shared/require-admin.ts) and the
// payload carries counts plus the latest filings with minimal fields only
// (no email, phone, or free-text PII).
serve(async (req) => {
  const corsResponse = handleCors(req);
  if (corsResponse) {
    return corsResponse;
  }

  const check = await requireAdmin(req);
  if (!check.ok) {
    return denyResponse(check, corsHeaders);
  }

  try {
    const admin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const [totalRes, pendingRes, latestRes] = await Promise.all([
      admin
        .from("adhesion_submissions")
        .select("id", { count: "exact", head: true }),
      admin
        .from("adhesion_submissions")
        .select("id", { count: "exact", head: true })
        .is("emailed_at", null),
      admin
        .from("adhesion_submissions")
        .select("created_at, nom, type_adhesion, emailed_at, directory_consent")
        .order("created_at", { ascending: false })
        .limit(10),
    ]);

    if (totalRes.error) throw totalRes.error;
    if (pendingRes.error) throw pendingRes.error;
    if (latestRes.error) throw latestRes.error;

    return createSuccessResponse(
      {
        success: true,
        data: {
          total: totalRes.count ?? 0,
          pending: pendingRes.count ?? 0,
          latest: (latestRes.data ?? []).map((row) => ({
            created_at: row.created_at,
            nom: row.nom,
            type_adhesion: row.type_adhesion,
            emailed_at: row.emailed_at,
            directory_consent: row.directory_consent ?? false,
          })),
        },
      },
      200,
      corsHeaders
    );
  } catch (error) {
    console.error("[admin-adhesions] Error reading filings:", error);
    return createErrorResponse(
      "Failed to read adhesion filings",
      500,
      corsHeaders,
      error
    );
  }
});
