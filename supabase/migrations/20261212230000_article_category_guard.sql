-- Category cleanup + guard, applied live 2026-12-12 (before-values snapshot:
-- ~/workspace/infochir/category-before.json). 37 spellings -> 24 canonical
-- values. Notes: INDEX-source rows keep 'Article'/'Article Original' on
-- purpose — the Index Medicus grid detects standalone articles by
-- category ILIKE '%article%'. Issue rows that wore 'Journal'/'Research'/
-- 'Infochir-RHCA' now carry their journal name (IGM/RHCA), matching the
-- rows that already did. Specialty was spelling-normalized in the same
-- pass but deliberately left unconstrained (finer-grained field).
alter table public.articles
  add constraint articles_category_valid
  check (category in ('Article','Article Original','Anesthésie','Anesthésiologie','Cardiologie','Chirurgie','Chirurgie / Anesthésiologie','Chirurgie / Médecine','Chirurgie Vasculaire','Chirurgie, Urologie','Éditorial','Gastroentérologie','Gynécologie','IGM','Médecine','Néonatologie','Neurologie','Neurosciences','Orthopédie','Pédiatrie','Radiologie','RHCA','Santé publique','Urologie'));
