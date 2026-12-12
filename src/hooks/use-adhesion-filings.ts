import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface AdhesionFiling {
  created_at: string;
  nom: string;
  type_adhesion: string;
  emailed_at: string | null;
  directory_consent: boolean;
}

export interface AdhesionFilings {
  total: number;
  pending: number;
  latest: AdhesionFiling[];
}

/**
 * Reads membership filings through the admin-adhesions edge function.
 * public.adhesion_submissions is service-role only, so the browser cannot
 * query it directly; the function gates on the caller's admin role.
 * Returns null data when the call fails — callers degrade to "—" instead
 * of breaking the page.
 */
export const useAdhesionFilings = () =>
  useQuery<AdhesionFilings | null>({
    queryKey: ["admin-adhesion-filings"],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("admin-adhesions");
      if (error) return null;
      const payload = data?.data ?? data;
      if (!payload || typeof payload.total !== "number") return null;
      return payload as AdhesionFilings;
    },
    retry: false,
    staleTime: 60_000,
  });
