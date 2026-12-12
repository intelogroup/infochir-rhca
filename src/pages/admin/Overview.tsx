import * as React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CheckCircle,
  AlertCircle,
  Download,
  Eye,
  Globe,
  Mail,
  UserPlus,
  Users,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAdminSummary, fmt } from "@/hooks/use-admin-summary";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { Card, CardContent } from "@/components/ui/card";

interface VerdictTileProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  ok?: boolean | null;
  to: string;
  linkLabel: string;
}

const VerdictTile = ({ icon: Icon, label, value, ok, to, linkLabel }: VerdictTileProps) => (
  <Card>
    <CardContent className="space-y-2 p-5">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <Icon className="h-4 w-4" />
          {label}
        </span>
        {ok != null &&
          (ok ? (
            <CheckCircle className="h-4 w-4 text-primary" />
          ) : (
            <AlertCircle className="h-4 w-4 text-yellow-500" />
          ))}
      </div>
      <div className="text-2xl font-bold">{value}</div>
      <Link
        to={to}
        className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
      >
        {linkLabel}
        <ArrowRight className="h-3 w-3" />
      </Link>
    </CardContent>
  </Card>
);

const Overview = () => {
  const { data: summary, isLoading: summaryLoading } = useAdminSummary();

  const { data: siteOk } = useQuery({
    queryKey: ["overview-site-status"],
    queryFn: async () => {
      try {
        const res = await fetch(window.location.origin + "/", { method: "HEAD" });
        return res.ok;
      } catch {
        return false;
      }
    },
    staleTime: 60_000,
  });

  const { data: emailConfig } = useQuery({
    queryKey: ["admin-email-config"],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("check-email-config");
      if (error) throw error;
      return data?.data ?? data;
    },
    retry: false,
  });
  const emailReady = emailConfig?.overall_status === "READY";

  // adhesion_submissions is service-role only: when the read is refused the
  // tile degrades to "—" instead of breaking the overview.
  const { data: pendingAdhesions } = useQuery({
    queryKey: ["overview-pending-adhesions"],
    queryFn: async () => {
      // adhesion_submissions is not in the generated Supabase types yet.
      const from = supabase.from as (table: string) => any;
      const { count, error } = await from("adhesion_submissions")
        .select("id", { count: "exact", head: true })
        .is("emailed_at", null);
      if (error) return null;
      return count ?? 0;
    },
    retry: false,
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Vue d'ensemble"
        description="L'état du site en un coup d'œil"
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        <VerdictTile
          icon={Globe}
          label="Site"
          value={siteOk == null ? "Vérification…" : siteOk ? "En ligne" : "Injoignable"}
          ok={siteOk == null ? null : siteOk}
          to="/admin/analytics"
          linkLabel="Santé du site"
        />
        <VerdictTile
          icon={Mail}
          label="Email"
          value={emailConfig == null ? "Vérification…" : emailReady ? "Configuré" : "À configurer"}
          ok={emailConfig == null ? null : emailReady}
          to="/admin/settings"
          linkLabel="Réglages email"
        />
        <VerdictTile
          icon={UserPlus}
          label="Adhésions en attente"
          value={pendingAdhesions == null ? "—" : fmt(pendingAdhesions)}
          ok={pendingAdhesions == null ? null : pendingAdhesions === 0}
          to="/adhesion"
          linkLabel="Voir le formulaire"
        />
        <VerdictTile
          icon={Users}
          label="Membres"
          value={summaryLoading ? "…" : fmt(summary?.total_members)}
          to="/admin/users"
          linkLabel="Gérer les membres"
        />
        <VerdictTile
          icon={Eye}
          label="Vues totales"
          value={summaryLoading ? "…" : fmt(summary?.total_views)}
          to="/admin/analytics"
          linkLabel="Voir les statistiques"
        />
        <VerdictTile
          icon={Download}
          label="Téléchargements"
          value={summaryLoading ? "…" : fmt(summary?.total_downloads)}
          to="/admin/analytics"
          linkLabel="Voir les statistiques"
        />
      </div>
    </div>
  );
};

export default Overview;
