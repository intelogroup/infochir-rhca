import { describe, expect, test } from "bun:test";
import { isCountablePath, isCountableMethod, pathnameOf, shapeHit } from "./hit-shape";

// The edge collector's counting rules (2026-12-12): page routes and
// document files count, static assets and plumbing never do, and the
// shaped row is capped and query-free before it reaches request_hits.

const get = (url: string, extra: Record<string, unknown> = {}) => ({
  method: "GET",
  url,
  userAgent: "Mozilla/5.0",
  ...extra,
});

describe("isCountablePath", () => {
  test("page routes count", () => {
    expect(isCountablePath("/")).toBe(true);
    expect(isCountablePath("/adhesion")).toBe(true);
    expect(isCountablePath("/rhca/articles/2026/une-etude")).toBe(true);
  });

  test("document files count", () => {
    expect(isCountablePath("/igm/IGM_no_42_15-11-24.pdf")).toBe(true);
    expect(isCountablePath("/docs/formulaire-adhesion-infochir-dec-2026.docx")).toBe(true);
    expect(isCountablePath("/docs/rapport.EPUB")).toBe(true);
  });

  test("static assets never count", () => {
    expect(isCountablePath("/assets/index-abc123.js")).toBe(false);
    expect(isCountablePath("/assets/index-abc123.css")).toBe(false);
    expect(isCountablePath("/images/cover.png")).toBe(false);
    expect(isCountablePath("/fonts/inter.woff2")).toBe(false);
    expect(isCountablePath("/lovable-uploads/photo.jpg")).toBe(false);
  });

  test("plumbing paths never count", () => {
    expect(isCountablePath("/sw.js")).toBe(false);
    expect(isCountablePath("/favicon.ico")).toBe(false);
    expect(isCountablePath("/robots.txt")).toBe(false);
    expect(isCountablePath("/sitemap.xml")).toBe(false);
    expect(isCountablePath("/ingest/e/")).toBe(false);
    expect(isCountablePath("/.netlify/functions/x")).toBe(false);
  });

  test("junk paths do not count", () => {
    expect(isCountablePath("")).toBe(false);
    expect(isCountablePath("relative/path")).toBe(false);
  });
});

describe("isCountableMethod", () => {
  test("GET and HEAD count, writes do not", () => {
    expect(isCountableMethod("GET")).toBe(true);
    expect(isCountableMethod("HEAD")).toBe(true);
    expect(isCountableMethod("POST")).toBe(false);
    expect(isCountableMethod("PUT")).toBe(false);
    expect(isCountableMethod("DELETE")).toBe(false);
  });
});

describe("pathnameOf", () => {
  test("strips origin, query and fragment", () => {
    expect(pathnameOf("https://info-chir.org/igm/x.pdf?utm=a#frag")).toBe("/igm/x.pdf");
    expect(pathnameOf("/adhesion?sent=1")).toBe("/adhesion");
    expect(pathnameOf("/rhca")).toBe("/rhca");
  });
});

describe("shapeHit", () => {
  test("shapes a page hit", () => {
    expect(shapeHit(get("https://info-chir.org/adhesion", { country: "ht" }))).toEqual({
      path: "/adhesion",
      user_agent: "Mozilla/5.0",
      referer: null,
      country: "HT",
    });
  });

  test("shapes a direct document hit with referer", () => {
    const hit = shapeHit(get("https://info-chir.org/igm/IGM_no_42.pdf", {
      userAgent: "GPTBot/1.0",
      referer: "https://chatgpt.com/",
      country: "US",
    }));
    expect(hit).toEqual({
      path: "/igm/IGM_no_42.pdf",
      user_agent: "GPTBot/1.0",
      referer: "https://chatgpt.com/",
      country: "US",
    });
  });

  test("drops assets, plumbing and non-GET requests", () => {
    expect(shapeHit(get("https://info-chir.org/assets/app.js"))).toBeNull();
    expect(shapeHit(get("https://info-chir.org/sw.js"))).toBeNull();
    expect(shapeHit({ method: "POST", url: "https://info-chir.org/adhesion" })).toBeNull();
  });

  test("caps long fields and rejects a bogus country", () => {
    const hit = shapeHit(get("https://info-chir.org/", {
      userAgent: "x".repeat(900),
      referer: "y".repeat(2000),
      country: "Haiti",
    }));
    expect(hit?.user_agent).toHaveLength(512);
    expect(hit?.referer).toHaveLength(1024);
    expect(hit?.country).toBeNull();
  });

  test("blank UA and referer become null, never empty strings", () => {
    const hit = shapeHit(get("https://info-chir.org/", { userAgent: "  ", referer: "" }));
    expect(hit?.user_agent).toBeNull();
    expect(hit?.referer).toBeNull();
  });

  test("never throws on hostile input", () => {
    expect(shapeHit(null as never)).toBeNull();
    expect(shapeHit({} as never)).toBeNull();
    expect(shapeHit(get("::not a url::"))).toBeNull();
  });
});
