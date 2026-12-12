import { expect, test, describe } from "bun:test";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";

// Regression guard for the /adhesion page Jim approved 2026-11-28:
// both routes must stay on the page — the downloadable official forms
// to fill, sign and email to Dr Télémaque, and the online filing form —
// and "Devenir membre" must stay in the footer rapid links pointing at
// /adhesion. Downloads updated 2026-12-09 (Jim's word): the single
// combined Nov 17 form is replaced by the two December 2026 documents —
// formulaire d'adhésion (new members) and formulaire de renouvellement
// d'engagement (current members).

const repoRoot = join(import.meta.dir, "..", "..");
const pageSource = readFileSync(join(import.meta.dir, "Adhesion.tsx"), "utf-8");
const routesSource = readFileSync(join(repoRoot, "src", "config", "routes.tsx"), "utf-8");
const footerSource = readFileSync(
  join(repoRoot, "src", "components", "layouts", "FooterSection.tsx"),
  "utf-8"
);

describe("Adhesion page", () => {
  test("route /adhesion is registered", () => {
    expect(routesSource).toContain('path="adhesion"');
  });

  test("footer rapid links carry Devenir membre -> /adhesion", () => {
    expect(footerSource).toContain('{ name: "Devenir membre", href: "/adhesion" }');
  });

  test("download route targets both December 2026 forms and names Télémaque's email", () => {
    expect(pageSource).toContain("tlmq15@gmail.com");
    for (const name of [
      "formulaire-adhesion-infochir-dec-2026",
      "formulaire-renouvellement-infochir-dec-2026",
    ]) {
      expect(pageSource).toContain(`/docs/${name}.pdf`);
      expect(pageSource).toContain(`/docs/${name}.docx`);
      const pdf = join(repoRoot, "public", "docs", `${name}.pdf`);
      expect(existsSync(pdf)).toBe(true);
      expect(statSync(pdf).size).toBeGreaterThan(10_000);
      expect(readFileSync(pdf).subarray(0, 5).toString("latin1")).toBe("%PDF-");
      const docx = join(repoRoot, "public", "docs", `${name}.docx`);
      expect(existsSync(docx)).toBe(true);
      expect(statSync(docx).size).toBeGreaterThan(10_000);
    }
    // The replaced November 2026 combined form is gone from the downloads.
    expect(
      existsSync(join(repoRoot, "public", "docs", "formulaire-adhesion-infochir-2026-11-17.pdf"))
    ).toBe(false);
  });

  test("online form carries the document's sections and submits to submit-adhesion", () => {
    for (const section of [
      "Informations générales",
      "Domaines d'intérêt et d'implication",
      "Disponibilité et engagement",
      "Compétences ou contributions particulières",
      "Engagement du membre",
      "Index Medicus",
    ]) {
      expect(pageSource).toContain(section);
    }
    expect(pageSource).toContain('"submit-adhesion"');
  });

  test("online form toggles between adhésion and renouvellement (Jim, 2026-12-09)", () => {
    expect(pageSource).toContain("Nouvelle adhésion");
    expect(pageSource).toContain("Renouvellement d'engagement");
    expect(pageSource).toContain('setTypeAdhesion("renouvellement")');
    expect(pageSource).toContain("je renouvelle mon adhésion");
    expect(pageSource).toContain("Je suis disposé(e) à continuer à :");
    expect(pageSource).toContain("Envoyer mon renouvellement d'engagement");
    // The old mid-form checkbox type section is gone.
    expect(pageSource).not.toContain("Type d'adhésion souhaité");
    expect(pageSource).not.toContain("Renouvellement / réengagement");
  });

  test("toggle stacks on mobile so both labels fit (Jim, 2026-12-09)", () => {
    // Phone check found the two options forced into one row: the long
    // "Renouvellement d'engagement" label was clipped under the selected pill.
    expect(pageSource).toContain("grid grid-cols-1 gap-2 rounded-lg bg-muted p-1 sm:grid-cols-2");
    expect(pageSource).toContain("h-auto whitespace-normal py-2 leading-snug");
    expect(pageSource).not.toContain("grid grid-cols-2 gap-2 rounded-lg bg-muted");
  });

  test("download buttons can wrap so they never cross the card edge (Jim, 2026-12-09)", () => {
    // Mac-Chrome check at 390px: the renouvellement buttons were content-width
    // with nowrap text and extended 23-33px past the card's right edge.
    const wrapClass = "h-auto max-w-full whitespace-normal py-2.5 text-left leading-snug";
    expect(pageSource.split(wrapClass).length - 1).toBe(4);
  });

  test("download card's email button reads 'Envoyer par email' (Jim, 2026-12-09)", () => {
    expect(pageSource).toContain("Envoyer par email");
    expect(pageSource).not.toContain("Envoyer au Dr Télémaque");
  });

  test("online form asks for public-directory consent and sends it (Jim, 2026-12-12)", () => {
    // Track B ruling: listing in the public members directory is opt-in,
    // asked on the form and carried in the submit payload.
    expect(pageSource).toContain("annuaire public des membres");
    expect(pageSource).toContain("directoryConsent");
    expect(pageSource).toContain('id="annuaire-consent"');
  });

  test("edge function files to Télémaque", () => {
    const fn = readFileSync(
      join(repoRoot, "supabase", "functions", "submit-adhesion", "index.ts"),
      "utf-8"
    );
    expect(fn).toContain("tlmq15@gmail.com");
    expect(fn).toContain("guardSubmission");
  });
});
