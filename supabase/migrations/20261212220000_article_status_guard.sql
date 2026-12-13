-- Guard against article status typos (e.g. 'pulished', 'Published') that
-- silently blocked the newsletter triggers, which fire only on the exact
-- value 'published'. Applied live 2026-12-12 after fixing 7 such rows.
-- Legitimate values are the ones the codebase understands: the admin form
-- writes 'draft'/'published', the atlas uses 'coming', and the article
-- list tolerates 'pending'. Anything else is now rejected at write time.
alter table public.articles
  add constraint articles_status_valid
  check (status in ('draft', 'pending', 'coming', 'published'));
