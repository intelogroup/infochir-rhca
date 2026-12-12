import { MainLayout } from "@/components/layouts/MainLayout";
import { PageHeader } from "@/components/ui/page-header";
import { SEO } from "@/components/seo/SEO";
import { TELEMAQUE_EMAIL } from "@/pages/Adhesion";

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="space-y-2">
    <h2 className="text-lg font-semibold">{title}</h2>
    <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">{children}</div>
  </div>
);

const Privacy = () => {
  return (
    <MainLayout>
      <SEO
        title="Politique de confidentialité | Info CHIR"
        description="Comment INFOCHIR/RHCA collecte, utilise et protège les données transmises par les formulaires du site info-chir.org."
        path="/privacy"
      />
      <PageHeader
        backLink="/"
        align="left"
        variant="brand"
        title="Politique de confidentialité"
        description="Les données que vous transmettez par les formulaires d'info-chir.org, et ce que nous en faisons."
      />
      <section className="section">
        <div className="mx-auto max-w-3xl space-y-8 px-4">
          <Section title="Données collectées">
            <p>
              Le site collecte uniquement les données que vous saisissez dans ses
              formulaires : le formulaire de contact (nom, adresse électronique,
              message), le formulaire d'adhésion (coordonnées, domaines d'intérêt,
              disponibilités et compétences déclarées), l'inscription à la
              newsletter (adresse électronique) et les formulaires de soumission
              d'articles ou de chapitres.
            </p>
          </Section>
          <Section title="Utilisation">
            <p>
              Ces données servent uniquement à répondre à vos messages, à traiter
              les demandes d'adhésion et les soumissions, et à envoyer la
              newsletter aux personnes inscrites. Elles ne sont ni vendues, ni
              cédées à des tiers à des fins commerciales.
            </p>
          </Section>
          <Section title="Conservation et accès">
            <p>
              Les données sont conservées dans la base de données du site. L'accès
              est restreint au secrétariat et à l'équipe éditoriale
              d'INFOCHIR/RHCA, dans la mesure nécessaire au traitement de chaque
              demande.
            </p>
          </Section>
          <Section title="Vos droits">
            <p>
              Vous pouvez demander l'accès à vos données, leur rectification ou
              leur suppression en écrivant au secrétariat :{" "}
              <a className="text-primary underline" href={`mailto:${TELEMAQUE_EMAIL}`}>
                {TELEMAQUE_EMAIL}
              </a>
              . Les demandes sont traitées dans un délai raisonnable.
            </p>
          </Section>
          <Section title="Modifications">
            <p>
              Cette politique peut être mise à jour pour refléter l'évolution du
              site et de ses services. La version publiée sur cette page est
              celle en vigueur.
            </p>
          </Section>
        </div>
      </section>
    </MainLayout>
  );
};

export default Privacy;
