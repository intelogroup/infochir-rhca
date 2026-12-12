import { describe, expect, test } from "bun:test";
import { trackPageViewViaSupabase, type PageViewDeps } from "./page-view";

// Behavioral tests for the F3 gate's live path (2026-12-11). Until the
// page-view write was isolated into ./page-view, the gate could only be
// pinned by reading track.ts source text; now the actual behavior —
// payload shape, error mapping, never-throws — is under test with stub
// dependencies and no Supabase client.

const info = {
  sessionId: "sess-1",
  userAgent: "UA",
  referrer: "https://example.com",
  pageUrl: "https://info-chir.org/rhca",
  screenSize: "390x844",
};

function deps(overrides: Partial<PageViewDeps> = {}): PageViewDeps {
  return {
    rpc: async () => ({ error: null }),
    clientInfo: () => info,
    ...overrides,
  };
}

describe("trackPageViewViaSupabase", () => {
  test("writes the page_view rpc payload and resolves true", async () => {
    const calls: { fn: string; args: Record<string, unknown> }[] = [];
    const ok = await trackPageViewViaSupabase("/rhca", deps({
      rpc: async (fn, args) => {
        calls.push({ fn, args });
        return { error: null };
      },
    }));
    expect(ok).toBe(true);
    expect(calls).toHaveLength(1);
    expect(calls[0].fn).toBe("track_user_event");
    expect(calls[0].args.p_event_type).toBe("page_view");
    expect(calls[0].args.p_session_id).toBe("sess-1");
    expect(calls[0].args.p_user_agent).toBe("UA");
    const data = calls[0].args.p_event_data as Record<string, unknown>;
    expect(data.route).toBe("/rhca");
    expect(data.screen_size).toBe("390x844");
    expect(typeof data.timestamp).toBe("string");
  });

  test("an rpc error resolves false and reports via onError", async () => {
    const seen: string[] = [];
    const ok = await trackPageViewViaSupabase("/igm", deps({
      rpc: async () => ({ error: { message: "rpc down" } }),
      onError: (message) => { seen.push(message); },
    }));
    expect(ok).toBe(false);
    expect(seen).toEqual(["Error tracking page view:"]);
  });

  test("a throwing rpc resolves false, never rejects", async () => {
    const seen: string[] = [];
    const ok = await trackPageViewViaSupabase("/igm", deps({
      rpc: async () => { throw new Error("network"); },
      onError: (message) => { seen.push(message); },
    }));
    expect(ok).toBe(false);
    expect(seen).toEqual(["Exception tracking page view:"]);
  });

  test("a throwing clientInfo resolves false, never rejects", async () => {
    const ok = await trackPageViewViaSupabase("/igm", deps({
      clientInfo: () => { throw new Error("no window"); },
    }));
    expect(ok).toBe(false);
  });

  test("onError is optional — errors still resolve false without it", async () => {
    const ok = await trackPageViewViaSupabase("/igm", deps({
      rpc: async () => ({ error: { message: "x" } }),
      onError: undefined,
    }));
    expect(ok).toBe(false);
  });
});
