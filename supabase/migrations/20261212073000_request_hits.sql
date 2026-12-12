-- request_hits: server-side request log for info-chir.org.
--
-- Written by the Netlify edge collector (netlify/edge-functions/
-- request-hit.ts) through the log-request-hit Supabase function
-- (service role). This is our own replacement for Netlify log
-- counting, which the Free plan gates: the table sees every document
-- request at the edge, including JS-invisible agents (GPTBot,
-- ClaudeBot, direct PDF fetchers) that PostHog/Supabase telemetry
-- never records. Read by the observability digest (Management API).
--
-- Retention is manual for now; the digest only reads a 7-day window.

create table if not exists public.request_hits (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  path text not null,
  user_agent text,
  referer text,
  country text
);

create index if not exists request_hits_created_at_idx
  on public.request_hits (created_at);

alter table public.request_hits enable row level security;

-- No anon/authenticated policies on purpose: writes are service-role
-- only (same posture as adhesion_submissions), reads go through the
-- Management API. The table never faces the public API.
