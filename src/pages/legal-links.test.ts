import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Regression guard for the dead footer links (Jim, 2026-12-11): the footer
// linked "Politique de confidentialité" -> /privacy and "Conditions
// d'utilisation" -> /terms, and a "Nous contacter" button -> /contact.
// None of those routes existed, so all three landed on the 404 page.
// Privacy and Terms are now real pages; contact points at the home page's
// contact form section (id="contact").

const srcRoot = join(import.meta.dir, "..");
const read = (rel: string) => readFileSync(join(srcRoot, rel), "utf8");

const routesSource = read("config/routes.tsx");
const footerSource = read("components/Footer.tsx");
const socialLinksSource = read("components/footer/SocialLinks.tsx");
const footerSectionSource = read("components/layouts/FooterSection.tsx");
const newsletterSource = read("components/home/NewsletterSection.tsx");

describe("footer legal + contact links (Jim, 2026-12-11)", () => {
  test("privacy and terms pages exist and are routed", () => {
    expect(routesSource).toContain('path="privacy"');
    expect(routesSource).toContain("element={<Privacy />}");
    expect(routesSource).toContain('path="terms"');
    expect(routesSource).toContain("element={<Terms />}");
    expect(read("pages/Privacy.tsx")).toContain("Politique de confidentialité");
    expect(read("pages/Terms.tsx")).toContain("Conditions d'utilisation");
  });

  test("footer still links to privacy and terms", () => {
    expect(footerSource).toContain('to="/privacy"');
    expect(footerSource).toContain('to="/terms"');
  });

  test("contact links target the home contact form, not a dead /contact route", () => {
    expect(socialLinksSource).not.toContain('to="/contact"');
    expect(socialLinksSource).toContain('to="/#contact"');
    expect(footerSectionSource).toContain('href: "/#contact"');
    expect(newsletterSource).toContain('id="contact"');
    expect(routesSource).not.toContain('path="contact"');
  });
});
