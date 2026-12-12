import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.48.1";
import { corsHeaders, handleCors } from "../_shared/cors.ts";
import { guardSubmission, blockedResponse, escapeHtml } from "../_shared/anti-spam.ts";
import { sendEmail } from "../_shared/email-sender.ts";

// Membership filings go to the secretariat (Dr Télémaque, president's office
// ratifies acceptance), with the site admins in copy like other filings.
const RECIPIENTS = [
  "tlmq15@gmail.com",
  "jimkalinov@gmail.com",
  "jalouidor@hotmail.com",
];

interface AdhesionRequest {
  nom: string;
  profession?: string;
  institution?: string;
  paysVille?: string;
  telephone?: string;
  email: string;
  typeAdhesion?: "nouveau" | "renouvellement";
  domaines?: string[];
  disponibilites?: string[];
  competences?: string;
  faitA?: string;
  directoryConsent?: boolean;
  hp?: string;
  t?: number;
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const list = (items?: string[]) =>
  items && items.length ? items.map((i) => `- ${i}`).join("\n") : "(aucun)";
const listHtml = (items?: string[]) =>
  items && items.length
    ? `<ul>${items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>`
    : "<p>(aucun)</p>";

serve(async (req: Request): Promise<Response> => {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    const data: AdhesionRequest = await req.json();

    if (!data.nom || !data.email) {
      return new Response(
        JSON.stringify({ success: false, error: "Nom et adresse électronique requis" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const guard = await guardSubmission(req, {
      form: "adhesion",
      name: data.nom,
      email: data.email,
      phone: data.telephone,
      message: data.competences || "",
      hp: data.hp,
      t: data.t,
    });
    if (!guard.ok) return blockedResponse(corsHeaders);

    // Store first (2026-11-28, Jim's word): a filing must never depend on
    // the email provider being up. The row is the record; email is one
    // delivery path, and the Gmail relay covers rows email could not send.
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") || "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || ""
    );
    const { data: stored, error: storeError } = await supabase
      .from("adhesion_submissions")
      .insert({
        nom: data.nom,
        profession: data.profession || null,
        institution: data.institution || null,
        pays_ville: data.paysVille || null,
        telephone: data.telephone || null,
        email: data.email,
        type_adhesion: data.typeAdhesion === "renouvellement"
          ? "Renouvellement d'engagement"
          : "Nouveau membre",
        domaines: data.domaines || [],
        disponibilites: data.disponibilites || [],
        competences: data.competences || null,
        fait_a: data.faitA || null,
        directory_consent: data.directoryConsent === true,
      })
      .select("id")
      .single();
    if (storeError || !stored) {
      console.error("[submit-adhesion] Store failed:", storeError);
      return new Response(
        JSON.stringify({ success: false, error: "Failed to store the filing" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const typeLabel = data.typeAdhesion === "renouvellement"
      ? "Renouvellement d'engagement"
      : "Nouveau membre";
    const when = new Date().toLocaleString("fr-FR", { dateStyle: "full", timeStyle: "medium" });

    const text = [
      "NOUVELLE DEMANDE D'ADHÉSION INFOCHIR/RHCA (formulaire en ligne)",
      `Reçue le ${when}.`,
      "",
      "Informations générales",
      `Prénom et Nom : ${data.nom}`,
      `Profession / spécialité : ${data.profession || ""}`,
      `Institution / organisme : ${data.institution || ""}`,
      `Pays / ville : ${data.paysVille || ""}`,
      `Téléphone : ${data.telephone || ""}`,
      `Adresse électronique : ${data.email}`,
      "",
      `Type d'adhésion : ${typeLabel}`,
      "",
      "Domaines d'intérêt et d'implication",
      list(data.domaines),
      "",
      "Disponibilité et engagement",
      list(data.disponibilites),
      "",
      "Compétences ou contributions particulières",
      data.competences || "(aucune)",
      "",
      `Fait à : ${data.faitA || ""}`,
      "Engagement du membre confirmé en ligne. La ratification formelle reste la copie signée du formulaire officiel, signée et scellée par le président.",
    ].join("\n");

    const row = (label: string, value?: string) =>
      `<p><strong>${label} :</strong> ${escapeHtml(value || "")}</p>`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Nouvelle demande d'adhésion INFOCHIR/RHCA</h2>
        <p>Demande déposée en ligne le ${escapeHtml(when)}.</p>
        <div style="background-color: #f4f4f4; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <h3 style="margin-top: 0;">Informations générales</h3>
          ${row("Prénom et Nom", data.nom)}
          ${row("Profession / spécialité", data.profession)}
          ${row("Institution / organisme", data.institution)}
          ${row("Pays / ville", data.paysVille)}
          ${row("Téléphone", data.telephone)}
          ${row("Adresse électronique", data.email)}
          ${row("Type d'adhésion", typeLabel)}
          <h3>Domaines d'intérêt et d'implication</h3>
          ${listHtml(data.domaines)}
          <h3>Disponibilité et engagement</h3>
          ${listHtml(data.disponibilites)}
          <h3>Compétences ou contributions particulières</h3>
          <p style="white-space: pre-line;">${escapeHtml(data.competences || "(aucune)")}</p>
          ${row("Fait à", data.faitA)}
        </div>
        <p style="color: #666; font-size: 12px;">Engagement confirmé en ligne. La ratification formelle reste la copie signée du formulaire officiel, signée et scellée par le président. Notification automatique du site InfoChir.</p>
      </div>`;

    let sentCount = 0;
    for (let i = 0; i < RECIPIENTS.length; i++) {
      if (i > 0) await delay(600);
      const result = await sendEmail(
        RECIPIENTS[i],
        `Adhésion INFOCHIR/RHCA : ${data.nom}`,
        html,
        text,
        data.email
      );
      if (result.success) sentCount++;
    }

    if (sentCount === 0) {
      // Stored but not emailed: still a success for the applicant — the
      // Gmail relay picks up rows with emailed_at null and delivers them.
      console.warn("[submit-adhesion] Stored, email delivery failed; relay will cover it");
      return new Response(
        JSON.stringify({ success: true, stored: true, emailed: false }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    await supabase
      .from("adhesion_submissions")
      .update({ emailed_at: new Date().toISOString() })
      .eq("id", stored.id);

    await delay(600);
    await sendEmail(
      data.email,
      "Votre demande d'adhésion INFOCHIR/RHCA a bien été reçue",
      `<p>Bonjour ${escapeHtml(data.nom)},</p><p>Votre demande d'adhésion (${escapeHtml(typeLabel)}) a bien été transmise au secrétariat d'INFOCHIR/RHCA. Pour la ratification formelle, envoyez la copie signée du formulaire officiel au Dr Télémaque (tlmq15@gmail.com).</p>`,
      `Bonjour ${data.nom},\n\nVotre demande d'adhésion (${typeLabel}) a bien été transmise au secrétariat d'INFOCHIR/RHCA. Pour la ratification formelle, envoyez la copie signée du formulaire officiel au Dr Télémaque (tlmq15@gmail.com).`,
      undefined
    );

    return new Response(
      JSON.stringify({ success: true, message: "Adhesion request sent" }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error) {
    console.error("[submit-adhesion] Unhandled error:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : "Unknown error occurred",
      }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
});
