import type { getClientInfo } from "./session";

/**
 * The Supabase page-view write, isolated from track.ts so the F3 gate's
 * live path is behaviorally testable (2026-12-11). Dependencies are
 * injected: this module never imports the Supabase client, so tests drive
 * it with stubs and no module side effects. track.ts wires the real
 * client in; the gate itself (SUPABASE_PAGE_VIEW_TRACKING) stays there.
 */
export interface PageViewDeps {
  rpc: (
    fn: string,
    args: Record<string, unknown>
  ) => Promise<{ error: unknown }>;
  clientInfo: () => ReturnType<typeof getClientInfo>;
  onError?: (message: string, error: unknown) => void;
}

export const trackPageViewViaSupabase = async (
  route: string,
  deps: PageViewDeps
): Promise<boolean> => {
  try {
    const clientInfo = deps.clientInfo();

    const { error } = await deps.rpc("track_user_event", {
      p_event_type: "page_view",
      p_session_id: clientInfo.sessionId,
      p_user_agent: clientInfo.userAgent,
      p_referrer: clientInfo.referrer,
      p_page_url: clientInfo.pageUrl,
      p_event_data: {
        route,
        screen_size: clientInfo.screenSize,
        timestamp: new Date().toISOString(),
      },
    });

    if (error) {
      deps.onError?.("Error tracking page view:", error);
      return false;
    }

    return true;
  } catch (error) {
    deps.onError?.("Exception tracking page view:", error);
    return false;
  }
};
