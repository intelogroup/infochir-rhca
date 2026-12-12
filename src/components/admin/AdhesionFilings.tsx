import * as React from "react";
import { UserPlus } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/admin/EmptyState";
import { useAdhesionFilings } from "@/hooks/use-adhesion-filings";

/**
 * Latest membership filings (adhésions), read through the admin-adhesions
 * edge function — public.adhesion_submissions is service-role only, so the
 * browser never queries it directly. Fails soft: an error renders the same
 * empty state as zero filings, with the counts line left blank.
 */
export const AdhesionFilings = () => {
  const { data: filings, isLoading } = useAdhesionFilings();
  const latest = filings?.latest ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserPlus className="h-5 w-5" />
          Demandes d'adhésion
        </CardTitle>
        <CardDescription>
          {filings
            ? `${filings.total} demande(s) reçue(s) · ${filings.pending} en attente d'envoi au secrétariat`
            : "Demandes reçues via le formulaire d'adhésion"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Chargement…</p>
        ) : latest.length === 0 ? (
          <EmptyState icon={UserPlus} message="Aucune demande d'adhésion pour le moment" />
        ) : (
          <ul className="divide-y divide-border">
            {latest.map((filing, index) => (
              <li
                key={`${filing.created_at}-${index}`}
                className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="font-medium">{filing.nom}</p>
                  <p className="text-sm text-muted-foreground">
                    {filing.type_adhesion} · {filing.created_at?.slice(0, 10)} · Annuaire :{" "}
                    {filing.directory_consent ? "oui" : "non"}
                  </p>
                </div>
                {filing.emailed_at ? (
                  <Badge variant="secondary">Transmise</Badge>
                ) : (
                  <Badge variant="default">En attente</Badge>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};
