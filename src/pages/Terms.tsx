import { MainLayout } from "@/components/layouts/MainLayout";
import { PageHeader } from "@/components/ui/page-header";
import { SEO } from "@/components/seo/SEO";
import { Link } from "react-router-dom";
import { TELEMAQUE_EMAIL } from "@/pages/Adhesion";

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="space-y-2">
    <h2 className="text-lg font-semibold">{title}</h2>
    <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">{children}</div>
  </div>
);

const Terms = () => {
  return (
    <MainLayout>
      <SEO
        title="Conditions d'utilisation | Info CHIR"
        description="Conditions d'utilisation du site info-chir.org, les publications scientifiques d'INFOCHIR/RHCA."
        path="/terms"
      />
      <PageHeader
        backLink="/"
        align="left"
        variant="brand"
        title="Conditions d'utilisation"
        description="Les règles qui s'appliquent à l'utilisation du site info-chir.org et de ses publications."
      />
      <section className="section">
        <div className="mx-auto max-w-3xl space-y-8 px-4">
          <Section title="Objet du site">
            <p>
              info-chir.org est le site d'INFOCHIR/RHCA. Il présente ses
              publications scientifiques — la Revue Haïtienne de Chirurgie et
              d'Anesthésiologie (RHCA), l'Info Gazette Médicale (IGM), l'Atlas
              de diagnostic chirurgical haïtien (ADCH) et l'Index Medicus —
              ainsi que la vie de l'association.
            </p>
          </Section>
          <Section title="Contenu scientifique">
            <p>
              Les contenus publiés le sont à titre d'information scientifique et
              de formation. Ils ne remplacent ni un avis médical, ni une
              décision clinique adaptée à un patient donné.
            </p>
          </Section>
          <Section title="Propriété intellectuelle">
            <p>
              Les textes, images et documents du site appartiennent à INFOCHIR/RHCA
              ou à leurs auteurs respectifs. Toute reproduction doit citer la
              source et l'auteur. Les noms et logos des publications sont la
              propriété de l'association.
            </p>
          </Section>
          <Section title="Soumissions">
            <p>
              Les auteurs qui soumettent un manuscrit ou un chapitre restent
              responsables de son contenu et de son originalité. Les modalités
              de soumission et d'évaluation sont décrites dans les{" "}
              <Link to="/directives" className="text-primary underline">
                directives aux auteurs
              </Link>
              .
            </p>
          </Section>
          <Section title="Responsabilité">
            <p>
              INFOCHIR/RHCA s'efforce de publier des informations exactes et à
              jour, sans pouvoir garantir l'absence d'erreurs. Le site peut
              contenir des liens vers des sites externes, dont l'association
              n'est pas responsable.
            </p>
          </Section>
          <Section title="Contact">
            <p>
              Pour toute question sur ces conditions, écrivez au secrétariat :{" "}
              <a className="text-primary underline" href={`mailto:${TELEMAQUE_EMAIL}`}>
                {TELEMAQUE_EMAIL}
              </a>
              .
            </p>
          </Section>
        </div>
      </section>
    </MainLayout>
  );
};

export default Terms;
