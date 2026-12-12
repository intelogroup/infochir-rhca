import { expect, test, describe } from "bun:test";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

// Test suite for the submit-adhesion edge function (Jim, 2026-11-28).
// The function was deployed 2026-11-28 via the Management API
// (POST /functions/deploy, ACTIVE v1, verify_jwt=false) and the online
// form on /adhesion invokes it by slug. These tests pin the contract
// that deploy depended on, including the two failures hit live that day:
// a missing transitive _shared import (error-logger.ts) broke bundling,
// and the repo config.toml had no [functions.submit-adhesion] section,
// so a future CLI deploy would not have matched the live settings.

const repoRoot = join(import.meta.dir, "..", "..");
const read = (...p: string[]) => readFileSync(join(repoRoot, ...p), "utf-8");

const fnSource = read("supabase", "functions", "submit-adhesion", "index.ts");
const config = read("supabase", "config.toml");
const antiSpam = read("supabase", "functions", "_shared", "anti-spam.ts");
const pageSource = read("src", "pages", "Adhesion.tsx");
const clientSource = read("src", "integrations", "supabase", "client.ts");

/** Extract one [functions.<slug>] section body from config.toml. */
function configSection(slug: string): string | null {
  const match = config.match(
    new RegExp(`\\[functions\\.${slug}\\]\\n([\\s\\S]*?)(?=\\n\\[|$)`)
  );
  return match ? match[1] : null;
}

describe("submit-adhesion — deployment config", () => {
  test("config.toml declares submit-adhesion with verify_jwt = false", () => {
    const section = configSection("submit-adhesion");
    expect(section).not.toBeNull();
    expect(section!).toContain("verify_jwt = false");
  });

  test("config.toml project_id is the project the site client talks to", () => {
    const projectId = config.match(/project_id = "([^"]+)"/)?.[1];
    expect(projectId).toBeTruthy();
    expect(clientSource).toContain(`https://${projectId}.supabase.co`);
  });

  test("every public form function the site invokes has verify_jwt = false", () => {
    for (const slug of ["send-contact-email", "newsletter-subscribe", "submit-adhesion"]) {
      const section = configSection(slug);
      expect(section).not.toBeNull();
      expect(section!).toContain("verify_jwt = false");
    }
  });
});

describe("submit-adhesion — filing contract", () => {
  test("filings are addressed to Dr Télémaque at the secretariat address", () => {
    expect(fnSource).toContain('"tlmq15@gmail.com"');
  });

  test("the applicant's email is the reply-to and gets an acknowledgment", () => {
    expect(fnSource).toContain("data.email");
    expect(fnSource).toContain("Votre demande d'adhésion INFOCHIR/RHCA a bien été reçue");
  });

  test("nom and email are required before anything is sent", () => {
    const validationIdx = fnSource.indexOf("Nom et adresse électronique requis");
    const sendIdx = fnSource.indexOf("sendEmail(");
    expect(validationIdx).toBeGreaterThan(-1);
    expect(sendIdx).toBeGreaterThan(validationIdx);
  });

  test("the anti-spam guard runs as the 'adhesion' form", () => {
    expect(fnSource).toContain('form: "adhesion"');
    expect(fnSource).toContain("guardSubmission");
    expect(fnSource).toContain("blockedResponse");
    // The shared guard's type union must accept the value the function passes.
    expect(antiSpam).toContain('"adhesion"');
  });

  test("the engagement text names the formal ratification path", () => {
    expect(fnSource).toContain("copie signée du formulaire officiel");
  });
});

describe("submit-adhesion — bundle completeness", () => {
  test("every relative import in the function and its _shared deps exists on disk", () => {
    const files = [
      join(repoRoot, "supabase", "functions", "submit-adhesion", "index.ts"),
      join(repoRoot, "supabase", "functions", "_shared", "cors.ts"),
      join(repoRoot, "supabase", "functions", "_shared", "anti-spam.ts"),
      join(repoRoot, "supabase", "functions", "_shared", "email-sender.ts"),
    ];
    const missing: string[] = [];
    for (const file of files) {
      const src = readFileSync(file, "utf-8");
      for (const m of src.matchAll(/from\s+"(\.[^"]+)"/g)) {
        const target = join(file, "..", m[1]);
        if (!existsSync(target)) missing.push(`${file} -> ${m[1]}`);
      }
    }
    expect(missing).toEqual([]);
  });
});

describe("submit-adhesion — store-first, Gmail relay fallback (2026-11-28)", () => {
  test("the filing is inserted into adhesion_submissions", () => {
    expect(fnSource).toContain('.from("adhesion_submissions")');
    expect(fnSource).toContain(".insert({");
    expect(fnSource).toContain("SUPABASE_SERVICE_ROLE_KEY");
  });

  test("the insert happens before the first email send", () => {
    const insertIdx = fnSource.indexOf('.from("adhesion_submissions")');
    const sendIdx = fnSource.indexOf("sendEmail(");
    expect(insertIdx).toBeGreaterThan(-1);
    expect(sendIdx).toBeGreaterThan(insertIdx);
  });

  test("a stored filing succeeds even when email delivery fails", () => {
    expect(fnSource).toContain("emailed: false");
    expect(fnSource).toContain("relay will cover it");
  });

  test("the directory consent is stored with the filing, defaulting to false", () => {
    expect(fnSource).toContain("directoryConsent?: boolean");
    expect(fnSource).toContain("directory_consent: data.directoryConsent === true");
  });

  test("successful email delivery stamps emailed_at so the relay skips the row", () => {
    expect(fnSource).toContain("emailed_at: new Date().toISOString()");
  });
});

describe("submit-adhesion — slug consistency", () => {
  test("page invoke slug, function folder and config section all agree", () => {
    expect(pageSource).toContain('"submit-adhesion"');
    expect(
      existsSync(join(repoRoot, "supabase", "functions", "submit-adhesion", "index.ts"))
    ).toBe(true);
    expect(configSection("submit-adhesion")).not.toBeNull();
  });
});
