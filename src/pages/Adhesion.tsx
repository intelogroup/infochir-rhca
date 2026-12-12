import { useRef, useState } from "react";
import { MainLayout } from "@/components/layouts/MainLayout";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { PageHeader } from "@/components/ui/page-header";
import { SEO } from "@/components/seo/SEO";
import { supabase } from "@/integrations/supabase/client";
import { Download, Mail, CheckCircle2 } from "lucide-react";

export const ADHESION_PDF_HREF = "/docs/formulaire-adhesion-infochir-dec-2026.pdf";
export const ADHESION_DOCX_HREF = "/docs/formulaire-adhesion-infochir-dec-2026.docx";
export const RENOUVELLEMENT_PDF_HREF = "/docs/formulaire-renouvellement-infochir-dec-2026.pdf";
export const RENOUVELLEMENT_DOCX_HREF = "/docs/formulaire-renouvellement-infochir-dec-2026.docx";
export const TELEMAQUE_EMAIL = "tlmq15@gmail.com";

const DOMAINES = [
  "Revue scientifique (RHCA)",
  "Gazette médicale (IGM)",
  "Atlas de diagnostic chirurgical haïtien (ADCH)",
  "Index Medicus",
  "Lecture critique et évaluation scientifique",
  "Développement académique et formation",
  "Édition et multimédia",
  "Relations publiques et communication",
  "Mobilisation de ressources et partenariats",
  "Activités administratives et organisationnelles",
];

const DISPONIBILITES = [
  "Participer aux assemblées générales et réunions institutionnelles",
  "Contribuer ponctuellement aux activités scientifiques ou éditoriales",
  "Participer régulièrement à un groupe de travail ou à une direction",
  "Relire ou évaluer des productions scientifiques",
  "Appuyer les activités de formation ou de mentorat",
  "Représenter INFOCHIR/RHCA dans certaines activités ou partenariats",
];

const toggle = (list: string[], value: string) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <label className="mb-1 block text-sm font-medium">{label}</label>
    {children}
  </div>
);

const CheckRow = ({
  id, label, checked, onChange,
}: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void }) => (
  <div className="flex items-start gap-2">
    <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} />
    <label htmlFor={id} className="text-sm leading-snug cursor-pointer">{label}</label>
  </div>
);

const Adhesion = () => {
  const renderedAt = useRef(Date.now());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [nom, setNom] = useState("");
  const [profession, setProfession] = useState("");
  const [institution, setInstitution] = useState("");
  const [paysVille, setPaysVille] = useState("");
  const [telephone, setTelephone] = useState("");
  const [email, setEmail] = useState("");
  const [typeAdhesion, setTypeAdhesion] = useState<"nouveau" | "renouvellement">("nouveau");
  const [domaines, setDomaines] = useState<string[]>([]);
  const [autreDomaine, setAutreDomaine] = useState("");
  const [disponibilites, setDisponibilites] = useState<string[]>([]);
  const [competences, setCompetences] = useState("");
  const [faitA, setFaitA] = useState("");
  const [engagement, setEngagement] = useState(false);
  const [directoryConsent, setDirectoryConsent] = useState(false);
  const [hp, setHp] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nom.trim() || !email.trim()) {
      toast.error("Veuillez saisir votre nom et votre adresse électronique");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Veuillez saisir une adresse électronique valide");
      return;
    }
    if (!engagement) {
      toast.error("Veuillez confirmer votre engagement pour envoyer la demande");
      return;
    }
    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke("submit-adhesion", {
        body: {
          nom, profession, institution, paysVille, telephone, email,
          typeAdhesion,
          domaines: autreDomaine.trim() ? [...domaines, `Autre : ${autreDomaine.trim()}`] : domaines,
          disponibilites, competences, faitA,
          directoryConsent,
          hp, t: renderedAt.current,
        },
      });
      if (error || !data?.success) throw new Error(error?.message || "send failed");
      setSent(true);
      toast.success(
        typeAdhesion === "nouveau"
          ? "Votre demande d'adhésion a été envoyée au secrétariat"
          : "Votre demande de renouvellement d'engagement a été envoyée au secrétariat"
      );
    } catch {
      toast.error(
        "L'envoi en ligne n'a pas abouti. Vous pouvez télécharger le formulaire, le remplir et l'envoyer par e-mail au Dr Télémaque."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <SEO
        title="Devenir membre | Info CHIR"
        description="Rejoignez INFOCHIR/RHCA : remplissez le formulaire d'adhésion ou de renouvellement d'engagement en ligne, ou téléchargez les formulaires officiels de décembre 2026 et envoyez-les signés au secrétariat."
        path="/adhesion"
      />
      <PageHeader
        backLink="/"
        align="left"
        variant="brand"
        title="Devenir membre d'INFOCHIR/RHCA"
        description="Formulaires d'adhésion et de renouvellement d'engagement des membres (décembre 2026). Deux voies au choix : le dépôt en ligne ci-dessous, ou le formulaire officiel à télécharger, remplir, signer et envoyer par e-mail."
      />

      <section className="section">
        <div className="container-content">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mx-auto max-w-3xl space-y-10"
          >
            {/* Route 1 — downloadable official form */}
            <div className="rounded-lg border border-border bg-card p-8 space-y-4">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <Download className="h-5 w-5" /> Le formulaire officiel à télécharger
              </h2>
              <p className="text-sm text-muted-foreground">
                Téléchargez le formulaire, remplissez-le et signez-le, puis envoyez-le par
                e-mail au Dr Télémaque, secrétariat d'INFOCHIR/RHCA, à{" "}
                <a className="text-primary underline" href={`mailto:${TELEMAQUE_EMAIL}`}>
                  {TELEMAQUE_EMAIL}
                </a>
                . C'est cette copie signée que le président ratifie, avec sa signature
                scellée, pour accepter l'adhésion.
              </p>
              <div className="space-y-3">
                <p className="text-sm font-medium">Nouveau membre — formulaire d'adhésion</p>
                <div className="flex flex-wrap gap-3">
                  <Button asChild className="h-auto max-w-full whitespace-normal py-2.5 text-left leading-snug">
                    <a href={ADHESION_PDF_HREF} download>
                      Télécharger le formulaire d'adhésion (PDF)
                    </a>
                  </Button>
                  <Button asChild variant="outline" className="h-auto max-w-full whitespace-normal py-2.5 text-left leading-snug">
                    <a href={ADHESION_DOCX_HREF} download>
                      Télécharger le formulaire d'adhésion (Word)
                    </a>
                  </Button>
                </div>
              </div>
              <div className="space-y-3">
                <p className="text-sm font-medium">Membre actuel — formulaire de renouvellement d'engagement</p>
                <div className="flex flex-wrap gap-3">
                  <Button asChild className="h-auto max-w-full whitespace-normal py-2.5 text-left leading-snug">
                    <a href={RENOUVELLEMENT_PDF_HREF} download>
                      Télécharger le formulaire de renouvellement (PDF)
                    </a>
                  </Button>
                  <Button asChild variant="outline" className="h-auto max-w-full whitespace-normal py-2.5 text-left leading-snug">
                    <a href={RENOUVELLEMENT_DOCX_HREF} download>
                      Télécharger le formulaire de renouvellement (Word)
                    </a>
                  </Button>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button asChild variant="outline">
                  <a href={`mailto:${TELEMAQUE_EMAIL}?subject=${encodeURIComponent("Formulaire d'adhésion INFOCHIR/RHCA")}`}>
                    <Mail className="mr-2 h-4 w-4" /> Envoyer par email
                  </a>
                </Button>
              </div>
            </div>

            {/* Route 2 — online filing, with the adhésion / renouvellement toggle */}
            <div className="rounded-lg border border-border bg-card p-8">
              <h2 className="text-xl font-semibold mb-6">Adhésion en ligne</h2>
              {!sent && (
                <div className="mb-8 space-y-3">
                  <h3 className="font-semibold">Type de demande</h3>
                  <div className="grid grid-cols-1 gap-2 rounded-lg bg-muted p-1 sm:grid-cols-2" role="group" aria-label="Type de demande">
                    <Button
                      type="button"
                      className="h-auto whitespace-normal py-2 leading-snug"
                      variant={typeAdhesion === "nouveau" ? "default" : "ghost"}
                      onClick={() => setTypeAdhesion("nouveau")}
                      aria-pressed={typeAdhesion === "nouveau"}
                    >
                      Nouvelle adhésion
                    </Button>
                    <Button
                      type="button"
                      className="h-auto whitespace-normal py-2 leading-snug"
                      variant={typeAdhesion === "renouvellement" ? "default" : "ghost"}
                      onClick={() => setTypeAdhesion("renouvellement")}
                      aria-pressed={typeAdhesion === "renouvellement"}
                    >
                      Renouvellement d'engagement
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {typeAdhesion === "nouveau"
                      ? "Vous rejoignez INFOCHIR/RHCA pour la première fois : remplissez le formulaire d'adhésion ci-dessous."
                      : "Vous êtes déjà membre : remplissez le formulaire de renouvellement d'engagement ci-dessous."}
                  </p>
                </div>
              )}
              {sent ? (
                <div className="flex items-start gap-3 rounded-md bg-primary/5 p-4">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 text-primary" />
                  <div className="text-sm space-y-2">
                    <p className="font-medium">Demande envoyée. Merci !</p>
                    <p className="text-muted-foreground">
                      Votre demande a été transmise au secrétariat (Dr Télémaque). Pour la
                      ratification formelle, la copie signée du formulaire officiel reste
                      nécessaire — vous pouvez la télécharger ci-dessus et l'envoyer par
                      e-mail. Si vous y avez consenti, vous apparaîtrez dans
                      l'annuaire public du site une fois membre.
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-8">
                  <div className="space-y-4">
                    <h3 className="font-semibold">Informations générales</h3>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Prénom et Nom *">
                        <Input value={nom} onChange={(e) => setNom(e.target.value)} required autoComplete="name" />
                      </Field>
                      <Field label="Profession / spécialité">
                        <Input value={profession} onChange={(e) => setProfession(e.target.value)} />
                      </Field>
                      <Field label="Institution / organisme d'appartenance">
                        <Input value={institution} onChange={(e) => setInstitution(e.target.value)} />
                      </Field>
                      <Field label="Pays / ville">
                        <Input value={paysVille} onChange={(e) => setPaysVille(e.target.value)} />
                      </Field>
                      <Field label="Téléphone">
                        <Input value={telephone} onChange={(e) => setTelephone(e.target.value)} autoComplete="tel" />
                      </Field>
                      <Field label="Adresse électronique *">
                        <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
                      </Field>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h3 className="font-semibold">Domaines d'intérêt et d'implication</h3>
                    <p className="text-sm text-muted-foreground">
                      {typeAdhesion === "nouveau"
                        ? "Je souhaite contribuer principalement aux productions suivantes :"
                        : "Je contribue actuellement ou souhaite contribuer principalement aux productions suivantes :"}
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {DOMAINES.map((d) => (
                        <CheckRow key={d} id={`domaine-${d}`} label={d} checked={domaines.includes(d)} onChange={() => setDomaines(toggle(domaines, d))} />
                      ))}
                    </div>
                    <Field label="Autre domaine">
                      <Input value={autreDomaine} onChange={(e) => setAutreDomaine(e.target.value)} />
                    </Field>
                  </div>

                  <div className="space-y-3">
                    <h3 className="font-semibold">Disponibilité et engagement</h3>
                    <p className="text-sm text-muted-foreground">
                      {typeAdhesion === "nouveau" ? "Je suis disposé(e) à :" : "Je suis disposé(e) à continuer à :"}
                    </p>
                    <div className="space-y-2">
                      {DISPONIBILITES.map((d) => (
                        <CheckRow key={d} id={`dispo-${d}`} label={d} checked={disponibilites.includes(d)} onChange={() => setDisponibilites(toggle(disponibilites, d))} />
                      ))}
                    </div>
                  </div>

                  <Field label="Compétences ou contributions particulières">
                    <Textarea
                      value={competences}
                      onChange={(e) => setCompetences(e.target.value)}
                      rows={4}
                      placeholder={typeAdhesion === "nouveau"
                        ? "Les compétences, expériences ou domaines avec lesquels vous souhaitez contribuer au développement de l'institution"
                        : "Les compétences, expériences ou domaines avec lesquels vous souhaitez continuer à contribuer au développement de l'institution"}
                    />
                  </Field>

                  <div className="space-y-3">
                    <h3 className="font-semibold">Engagement du membre</h3>
                    <p className="text-sm text-muted-foreground">
                      {typeAdhesion === "nouveau"
                        ? "Étant bien imbu/e de la mission et de la vision de l'Association INFOCHIR/RHCA, considérant que c'est une opportunité pour moi d'apporter ma contribution au développement de la production médicale scientifique en Haïti, par la présente, je sollicite mon adhésion au sein de l'Association. Je reconnais adhérer aux objectifs scientifiques, académiques et institutionnels de l'Association et je m'engage à respecter ses valeurs et orientations, à participer, sauf cas de force majeure, aux assemblées générales et activités collectives, et à favoriser un esprit de collaboration, de rigueur scientifique et de solidarité institutionnelle."
                        : "Étant bien imbu/e de la mission et de la vision de l'Association INFOCHIR/RHCA, considérant que c'est une opportunité pour moi de continuer à apporter ma contribution au développement de la production médicale scientifique en Haïti, par la présente, je renouvelle mon adhésion à l'Association. Je reconnais adhérer aux objectifs scientifiques, académiques et institutionnels de l'Association et je m'engage à respecter ses valeurs et orientations, à participer, sauf cas de force majeure, aux assemblées générales et activités collectives, et à favoriser un esprit de collaboration, de rigueur scientifique et de solidarité institutionnelle."}
                    </p>
                    <Field label="Fait à">
                      <Input value={faitA} onChange={(e) => setFaitA(e.target.value)} placeholder="Ville" />
                    </Field>
                    <CheckRow
                      id="engagement"
                      label="Je confirme cet engagement *"
                      checked={engagement}
                      onChange={setEngagement}
                    />
                    <CheckRow
                      id="annuaire-consent"
                      label="J'accepte que mon nom, ma profession et mon institution apparaissent dans l'annuaire public des membres."
                      checked={directoryConsent}
                      onChange={setDirectoryConsent}
                    />
                  </div>

                  {/* Honeypot — hidden from humans */}
                  <input
                    type="text" name="hp" value={hp} onChange={(e) => setHp(e.target.value)}
                    className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true"
                  />

                  <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
                    {isSubmitting
                      ? "Envoi en cours…"
                      : typeAdhesion === "nouveau"
                        ? "Envoyer ma demande d'adhésion"
                        : "Envoyer mon renouvellement d'engagement"}
                  </Button>
                </form>
              )}
            </div>
          </motion.div>
        </div>
      </section>
    </MainLayout>
  );
};

export default Adhesion;
