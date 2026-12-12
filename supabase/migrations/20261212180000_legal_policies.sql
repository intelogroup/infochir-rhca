-- Legal policies (Track B, Jim's rulings 2026-12-12):
--
-- 1. Directory consent: adhesion_submissions gains directory_consent.
--    The /adhesion form asks explicitly whether the member accepts that
--    their name, profession and institution appear in the public members
--    directory. Unchecked by default; existing filings predate the
--    question and stay false (listings stay until a member objects).
--
-- 2. Retention: telemetry and send-log rows are deleted after 24 months
--    by public.purge_old_telemetry(), scheduled monthly via pg_cron.
--    The function touches ONLY the eight telemetry/log tables below —
--    never adhesion_submissions (association archives), articles,
--    newsletter_subscriptions or members data. This supersedes the
--    "retention is manual for now" note on request_hits.
--    Donation records (7 years, accounting) live with the association's
--    books, not in a site table, so no purge covers them.

alter table public.adhesion_submissions
  add column if not exists directory_consent boolean not null default false;

create or replace function public.purge_old_telemetry()
returns table (table_name text, deleted_rows bigint)
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  cutoff timestamptz := now() - interval '24 months';
  n bigint;
begin
  delete from public.user_events where created_at < cutoff;
  get diagnostics n = row_count;
  table_name := 'user_events'; deleted_rows := n; return next;

  delete from public.download_events where created_at < cutoff;
  get diagnostics n = row_count;
  table_name := 'download_events'; deleted_rows := n; return next;

  delete from public.error_events where created_at < cutoff;
  get diagnostics n = row_count;
  table_name := 'error_events'; deleted_rows := n; return next;

  delete from public.performance_metrics where created_at < cutoff;
  get diagnostics n = row_count;
  table_name := 'performance_metrics'; deleted_rows := n; return next;

  delete from public.function_errors where created_at < cutoff;
  get diagnostics n = row_count;
  table_name := 'function_errors'; deleted_rows := n; return next;

  delete from public.newsletter_send_log where created_at < cutoff;
  get diagnostics n = row_count;
  table_name := 'newsletter_send_log'; deleted_rows := n; return next;

  delete from public.request_hits where created_at < cutoff;
  get diagnostics n = row_count;
  table_name := 'request_hits'; deleted_rows := n; return next;

  delete from public.form_submission_log where created_at < cutoff;
  get diagnostics n = row_count;
  table_name := 'form_submission_log'; deleted_rows := n; return next;

  return;
end;
$$;

-- Monthly run: day 1 at 03:00 UTC. Unschedule first so re-applying the
-- migration never stacks duplicate jobs.
do $$
begin
  perform cron.unschedule('purge-old-telemetry-monthly');
exception when others then
  null; -- job does not exist yet
end;
$$;

select cron.schedule(
  'purge-old-telemetry-monthly',
  '0 3 1 * *',
  $$select public.purge_old_telemetry();$$
);
