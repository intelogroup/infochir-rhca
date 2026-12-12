import { describe, expect, test } from "bun:test";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

// Regression guard for the dead "directives pour les auteurs" links
// (Jim, 2026-12-11): several sidebars and the directives page itself linked
// to /rhca/directives, /igm/directives and /atlas/directives, none of which
// existed as routes, so every click landed on the 404 page. The canonical
// page is /directives; the old URLs survive as alias routes.

const srcRoot = join(import.meta.dir, "..");
const routesSource = readFileSync(join(srcRoot, "config/routes.tsx"), "utf8");

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith(".tsx") ? [p] : [];
  });

const allSources = walk(srcRoot)
  .filter((p) => !p.endsWith(".test.ts") && !p.endsWith(".test.tsx"))
  .map((p) => readFileSync(p, "utf8"))
  .join("\n");

describe("directives links (Jim, 2026-12-11)", () => {
  test("no source links to the dead per-publication directives URLs", () => {
    // Links carry a leading slash ('"/rhca/directives"'); route definitions
    // do not ('path="rhca/directives"'), so the slashed form must be gone.
    for (const dead of ['"/rhca/directives"', '"/igm/directives"', '"/atlas/directives"']) {
      expect(allSources).not.toContain(dead);
    }
    expect(allSources).toContain('"/directives"');
  });

  test("the directives page and its three aliases are routed", () => {
    for (const path of ["directives", "rhca/directives", "igm/directives", "atlas/directives"]) {
      expect(routesSource).toContain(`path="${path}"`);
      expect(routesSource).toContain("element={<Directives />}");
    }
  });

  test("the Atlas page answers to /atlas and /adch as well as /adc (Jim, 2026-12-11)", () => {
    for (const path of ["adc", "atlas", "adch"]) {
      expect(routesSource).toContain(`path="${path}"`);
    }
    expect(routesSource).toContain("element={<ADC />}");
  });

  test("no source links to the dead editorial URLs", () => {
    expect(allSources).not.toContain('to="/editorial"');
    expect(allSources).not.toContain('"/igm/editorial-committee"');
    expect(allSources).toContain('"/editorial-committee"');
  });
});
