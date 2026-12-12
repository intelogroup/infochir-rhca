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
        description="Comment INFOCHIR/RHCA collecte, utilise et protège les données transmises par les formulaires du site info-chir.org et les données techniques de navigation."
        path="/privacy"
      />
      <PageHeader
        backLink="/"
        align="left"
        variant="brand"
        title="Politique de confidentialité"
        description="Les données que vous transmettez par les formulaires d'info-chir.org et celles recueillies lors de votre navigation, et ce que nous en faisons."
      />
      <section className="section">
        <div className="mx-auto max-w-3xl space-y-8 px-4">
          <Section title="Données collectées">
            <p>
              Le site collecte d'abord les données que vous saisissez dans ses
              formulaires : le formulaire de contact (nom, adresse électronique,
              téléphone facultatif, message), le formulaire d'adhésion (nom,
              profession, institution, pays et ville, téléphone, adresse
              électronique, domaines d'intérêt, disponibilités et compétences
              déclarées), l'inscription à la newsletter (adresse électronique),
              les formulaires de soumission d'articles ou de chapitres, et le
              formulaire de don (nom, adresse électronique, montant ; le
              paiement lui-même est traité par Stripe, qui reçoit vos données
              de paiement).
            </p>
            <p>
              Le site recueille aussi automatiquement des données techniques lors
              de votre navigation : pages et documents consultés, téléchargés ou
              partagés, recherches effectuées, page de provenance, navigateur
              utilisé et taille d'écran, mesures de performance et erreurs
              techniques rencontrées. Le serveur conserve en outre un journal
              des requêtes (page demandée, navigateur, page de provenance).
              Lors de l'envoi d'un formulaire, votre adresse IP est journalisée
              afin de prévenir les envois abusifs.
            </p>
            <p>
              L'annuaire public du site affiche le nom, la profession et
              l'institution des membres de l'association qui y ont consenti
              lors de leur adhésion. Ce consentement peut être retiré à tout
              moment, sur simple demande au secrétariat : le nom est alors
              retiré de l'annuaire.
            </p>
          </Section>
          <Section title="Utilisation">
            <p>
              Les données des formulaires servent à répondre à vos messages, à
              traiter les demandes d'adhésion et les soumissions, à envoyer la
              newsletter aux personnes inscrites et à traiter les dons. Les
              données techniques servent à mesurer l'audience du site, à
              l'améliorer, à diagnostiquer les erreurs et à prévenir les abus.
              Aucune de ces données n'est vendue, ni cédée à des tiers à des
              fins commerciales.
            </p>
          </Section>
          <Section title="Traceurs et stockage local">
            <p>
              La mesure d'audience est réalisée avec PostHog, par
              l'intermédiaire du site lui-même. Elle dépose des identifiants
              dans des témoins (cookies) et dans le stockage local de votre
              navigateur afin de distinguer les visites ; elle ne comprend
              aucun enregistrement de session. Le site conserve également,
              dans le stockage local de votre navigateur, un identifiant de
              session de mesure, la session de connexion des administrateurs et
              quelques préférences d'affichage.
            </p>
          </Section>
          <Section title="Conservation et accès">
            <p>
              Les données sont conservées dans la base de données du site,
              hébergée par Supabase. Le site est hébergé par Netlify. Les
              envois de formulaires sont transmis par courrier électronique au
              secrétariat et aux administrateurs du site, acheminés par le
              service Resend. La mesure d'audience est traitée par PostHog,
              les paiements de dons par Stripe, et les polices de caractères
              du site sont servies par Google Fonts. L'accès aux données est
              restreint au secrétariat et à l'équipe éditoriale
              d'INFOCHIR/RHCA, dans la mesure nécessaire au traitement de
              chaque demande.
            </p>
            <p>
              Les données techniques de navigation et les journaux d'envois
              sont conservés vingt-quatre (24) mois, puis supprimés. Les
              demandes d'adhésion sont conservées sans limitation de durée,
              comme archives de l'association. Les informations relatives aux
              dons (nom, adresse électronique et montant) sont conservées
              sept (7) ans, pour la comptabilité de l'association.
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
