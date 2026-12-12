import { describe, expect, test, afterEach } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Edge cases for the observability suite (2026-12-11, Jim's ask).
// canonical-sources.test.ts pins the F3/F5 decisions; this file pushes on
// the corners: hostile error shapes, truncation boundaries, and the
// persistError fetch contract (URL, payload, never-throws).

const repoRoot = join(import.meta.dir, "../../..");
const loggerPath = join(repoRoot, "supabase/functions/_shared/error-logger.ts");
const trackSource = readFileSync(join(repoRoot, "src/lib/analytics/track.ts"), "utf8");

const realFetch = globalThis.fetch;
const realEnv = { ...process.env };

afterEach(() => {
  globalThis.fetch = realFetch;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  Object.assign(process.env, realEnv);
});

describe("buildErrorRow — hostile inputs", async () => {
  const { buildErrorRow } = await import(loggerPath);

  test("null and undefined errors stringify instead of throwing", () => {
    expect(buildErrorRow("ctx", null).message).toBe("null");
    expect(buildErrorRow("ctx", undefined).message).toBe("undefined");
  });

  test("a bare string error is its own message, stack is null", () => {
    const row = buildErrorRow("ctx", "plain failure");
    expect(row.message).toBe("plain failure");
    expect(row.stack).toBeNull();
  });

  test("non-string message fields are coerced", () => {
    expect(buildErrorRow("ctx", { message: 123 }).message).toBe("123");
    expect(buildErrorRow("ctx", { code: 42 }).message).toBe("[object Object]");
  });

  test("non-string context is coerced", () => {
    expect(buildErrorRow(42 as unknown as string, new Error("x")).context).toBe("42");
  });

  test("stack truncates at exactly 8000 chars", () => {
    const err = new Error("m");
    err.stack = "s".repeat(9001);
    expect(String(buildErrorRow("ctx", err).stack).length).toBe(8000);
  });

  test("fields at exactly the cap pass through untouched", () => {
    const row = buildErrorRow("c".repeat(500), new Error("m".repeat(2000)));
    expect(String(row.context).length).toBe(500);
    expect(String(row.message).length).toBe(2000);
  });

  test("an error whose message getter throws still yields a row", () => {
    const evil = {};
    Object.defineProperty(evil, "message", { get() { throw new Error("trap"); } });
    // Safe reads (2026-12-11 fix): the trapped getter degrades to a marker
    // instead of throwing — buildErrorRow must never throw.
    const row = buildErrorRow("ctx", evil);
    expect(row.message).toBe("[unreadable error]");
    expect(row.context).toBe("ctx");
  });

  test("an error whose stack getter throws yields a null stack", () => {
    const evil = { message: "readable" };
    Object.defineProperty(evil, "stack", { get() { throw new Error("trap"); } });
    const row = buildErrorRow("ctx", evil);
    expect(row.message).toBe("readable");
    expect(row.stack).toBeNull();
  });
});

describe("persistError — fetch contract", async () => {
  const { persistError } = await import(loggerPath);

  function stubFetch(impl: (url: string, init: RequestInit) => unknown) {
    const calls: { url: string; init: RequestInit }[] = [];
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return impl(url, init);
    }) as typeof fetch;
    return calls;
  }

  test("posts the truncated row to the function_errors REST endpoint", async () => {
    process.env.SUPABASE_URL = "https://proj.example";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "k";
    const calls = stubFetch(() => ({ ok: true }));
    await expect(persistError("ctx", new Error("boom"))).resolves.toBe(true);
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://proj.example/rest/v1/function_errors");
    const body = JSON.parse(String(calls[0].init.body));
    expect(body.context).toBe("ctx");
    expect(body.message).toBe("boom");
    expect(calls[0].init.headers).toMatchObject({ apikey: "k", Authorization: "Bearer k" });
  });

  test("a non-ok response resolves false", async () => {
    process.env.SUPABASE_URL = "https://proj.example";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "k";
    stubFetch(() => ({ ok: false, status: 500 }));
    await expect(persistError("ctx", new Error("boom"))).resolves.toBe(false);
  });

  test("a throwing fetch resolves false, never rejects", async () => {
    process.env.SUPABASE_URL = "https://proj.example";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "k";
    stubFetch(() => { throw new Error("network down"); });
    await expect(persistError("ctx", new Error("boom"))).resolves.toBe(false);
  });

  test("missing key means no fetch attempt at all", async () => {
    process.env.SUPABASE_URL = "https://proj.example";
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    const calls = stubFetch(() => ({ ok: true }));
    await expect(persistError("ctx", new Error("boom"))).resolves.toBe(false);
    expect(calls).toHaveLength(0);
  });
});

describe("F3 gate — ordering inside trackPageView", () => {
  test("the gate returns before any Supabase rpc is reachable", () => {
    const gateAt = trackSource.indexOf("if (!SUPABASE_PAGE_VIEW_TRACKING)");
    expect(gateAt).toBeGreaterThan(-1);
    // The gate's own if-block (up to its closing brace) must contain only
    // the early return — no client-info work, no rpc — and it must close
    // before the live path's try block begins.
    const blockEnd = trackSource.indexOf("\n  }", gateAt);
    const gateBlock = trackSource.slice(gateAt, blockEnd);
    expect(gateBlock).toContain("return true");
    expect(gateBlock).not.toContain("getClientInfo");
    expect(gateBlock).not.toContain("supabase.rpc");
    expect(trackSource.indexOf("try {", gateAt)).toBeGreaterThan(blockEnd);
  });
});

describe("wave 2 — logError never throws (it is called from catch blocks)", async () => {
  const { logError } = await import(loggerPath);
  const realError = console.error;
  afterEach(() => { console.error = realError; });

  test("null and undefined errors log instead of throwing", () => {
    console.error = () => {};
    expect(() => logError("ctx", null)).not.toThrow();
    expect(() => logError("ctx", undefined)).not.toThrow();
  });

  test("string and numeric errors log instead of throwing", () => {
    console.error = () => {};
    expect(() => logError("ctx", "plain failure")).not.toThrow();
    expect(() => logError("ctx", 42)).not.toThrow();
  });
});

describe("wave 2 — buildErrorRow more shapes", async () => {
  const { buildErrorRow } = await import(loggerPath);

  test("a non-string stack is coerced", () => {
    expect(buildErrorRow("ctx", { message: "m", stack: 42 }).stack).toBe("42");
  });

  test("an empty-message Error yields an empty message, stack kept", () => {
    const row = buildErrorRow("ctx", new Error(""));
    expect(row.message).toBe("");
    expect(String(row.stack)).toContain("Error");
  });

  test("a 2001-char message truncates to exactly 2000", () => {
    expect(String(buildErrorRow("ctx", new Error("m".repeat(2001))).message).length).toBe(2000);
  });
});

describe("wave 2 — persistError empty-string env", async () => {
  const { persistError } = await import(loggerPath);

  test("empty-string env values count as missing (no fetch)", async () => {
    process.env.SUPABASE_URL = "";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "";
    let called = 0;
    globalThis.fetch = (async () => { called++; return { ok: true }; }) as typeof fetch;
    await expect(persistError("ctx", new Error("boom"))).resolves.toBe(false);
    expect(called).toBe(0);
  });
});
