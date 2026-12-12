import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Observability plan (2026-12-11, Jim): F3 canonical sources + F5 durable
// function-error records. These tests pin the decisions so a future edit
// cannot silently restore the dual page-view writes or drop persistence.

const repoRoot = join(import.meta.dir, "../../..");
const trackSource = readFileSync(join(repoRoot, "src/lib/analytics/track.ts"), "utf8");
const loggerPath = join(repoRoot, "supabase/functions/_shared/error-logger.ts");
const loggerSource = readFileSync(loggerPath, "utf8");

describe("F3 — canonical telemetry sources", () => {
  test("page views are no longer written to Supabase user_events", () => {
    expect(trackSource).toContain("SUPABASE_PAGE_VIEW_TRACKING = false");
    expect(trackSource).toContain("if (!SUPABASE_PAGE_VIEW_TRACKING)");
  });

  test("the decision and its reason are documented at the gate", () => {
    expect(trackSource).toContain("PostHog is canonical for BEHAVIOR");
    expect(trackSource).toContain("user_events is canonical for CONTENT");
  });

  test("content emitters stay wired (view/share/download/search/conversion)", () => {
    for (const t of ["view", "share", "download", "search", "conversion"]) {
      expect(trackSource).toContain(`p_event_type: '${t}'`);
    }
  });
});

describe("F5 — durable edge-function error records", () => {
  test("logError persists to function_errors, fire-and-forget", () => {
    expect(loggerSource).toContain("function_errors");
    expect(loggerSource).toContain("persistError(context, error)");
    expect(loggerSource).toContain("SUPABASE_SERVICE_ROLE_KEY");
  });

  test("buildErrorRow shapes and truncates the payload", async () => {
    const { buildErrorRow } = await import(loggerPath);
    const err = new Error("boom");
    const row = buildErrorRow("ctx", err) as Record<string, unknown>;
    expect(row.context).toBe("ctx");
    expect(row.message).toBe("boom");
    expect(String(row.stack)).toContain("boom");
    const long = buildErrorRow("x".repeat(900), new Error("y".repeat(3000)));
    expect(String(long.context).length).toBe(500);
    expect(String(long.message).length).toBe(2000);
  });

  test("persistError resolves false (never throws) without env", async () => {
    const { persistError } = await import(loggerPath);
    await expect(persistError("ctx", new Error("boom"))).resolves.toBe(false);
  });
});
