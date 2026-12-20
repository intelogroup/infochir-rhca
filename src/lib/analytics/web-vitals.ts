import { onCLS, onINP, onLCP, onFCP, onTTFB, type Metric } from 'web-vitals';
import { supabase } from '@/integrations/supabase/client';
import { getSessionId } from './session';

// Every metric captured so far this page view, keyed by metric name.
// Callbacks keep firing (reportAllChanges) so this always holds the latest
// value — CLS and INP in particular keep updating until the page hides.
const collected: Record<string, { value: number; rating: string }> = {};
let flushed = false;

const record = (metric: Metric) => {
  collected[metric.name] = { value: metric.value, rating: metric.rating };
};

// Single flush, at the end of the page view, carrying every metric captured
// so far. The previous version flushed on a 5s debounce and marked itself
// done, so late-arriving metrics (final CLS, INP after interaction) were
// recorded in memory but never sent — INP effectively never reached the DB.
const flush = () => {
  if (flushed) return;
  flushed = true;
  if (Object.keys(collected).length === 0) return;
  // Send with keepalive, straight to PostgREST. This runs while the page
  // is unloading (pagehide / tab hidden), where browsers cancel ordinary
  // in-flight requests — the supabase-js insert here was silently lost
  // for most page views (44 rows in the week after this collector
  // shipped, against ~20 human pageviews a day; two fully silent days
  // on 2026-12-19/20). keepalive lets the request outlive the page.
  try {
    void fetch(`${supabase.supabaseUrl}/rest/v1/performance_metrics`, {
      method: 'POST',
      keepalive: true,
      headers: {
        apikey: supabase.supabaseKey,
        Authorization: `Bearer ${supabase.supabaseKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        session_id: getSessionId(),
        page_url: window.location.href.slice(0, 2000),
        route: window.location.pathname.slice(0, 500),
        user_agent: navigator.userAgent.slice(0, 500),
        screen_size: `${window.innerWidth}x${window.innerHeight}`,
        web_vitals: collected,
      }),
    }).catch(() => {
      // Swallow — never break the app
    });
  } catch {
    // Swallow — never break the app
  }
};

export const initWebVitals = () => {
  if (!import.meta.env.PROD && import.meta.env.VITE_DEBUG_ANALYTICS !== 'true') {
    return;
  }
  try {
    onCLS(record, { reportAllChanges: true });
    onINP(record, { reportAllChanges: true });
    onLCP(record, { reportAllChanges: true });
    onFCP(record);
    onTTFB(record);

    // One flush when the page view ends: pagehide is the reliable signal,
    // visibilitychange to hidden covers mobile tab/app switches that may
    // not be followed by a pagehide we can still act on.
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flush();
    });
  } catch {
    // ignore
  }
};
