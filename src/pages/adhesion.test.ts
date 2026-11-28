import { expect, test, describe } from "bun:test";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";

// Regression guard for the /adhesion page Jim approved 2026-11-28:
// both routes must stay on the page — the downloadable official form
// (17 novembre 2026) to fill, sign and email to Dr Télémaque, and the
// online filing form — and "Devenir membre" must stay in the footer
// rapid links pointing at /adhesion.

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

  test("download route targets the installed dated form and names Télémaque's email", () => {
    expect(pageSource).toContain("/docs/formulaire-adhesion-infochir-2026-11-17.pdf");
    expect(pageSource).toContain("tlmq15@gmail.com");
    const pdf = join(repoRoot, "public", "docs", "formulaire-adhesion-infochir-2026-11-17.pdf");
    expect(existsSync(pdf)).toBe(true);
    expect(statSync(pdf).size).toBeGreaterThan(10_000);
    expect(readFileSync(pdf).subarray(0, 5).toString("latin1")).toBe("%PDF-");
    const docx = join(repoRoot, "public", "docs", "formulaire-adhesion-infochir-2026-11-17.docx");
    expect(existsSync(docx)).toBe(true);
  });

  test("online form carries the document's sections and submits to submit-adhesion", () => {
    for (const section of [
      "Informations générales",
      "Type d'adhésion souhaité",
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

  test("edge function files to Télémaque", () => {
    const fn = readFileSync(
      join(repoRoot, "supabase", "functions", "submit-adhesion", "index.ts"),
      "utf-8"
    );
    expect(fn).toContain("tlmq15@gmail.com");
    expect(fn).toContain("guardSubmission");
  });
});
