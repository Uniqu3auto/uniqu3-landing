-- Owner-entered tracked history. Not shown on the public site.
-- Run this in the Supabase SQL editor after the migrations (the SQL editor role can write).

insert into public.click_baselines (source, count, as_of, note)
values ('family_friends', 100, date '2026-12-11', 'Family and friends (tracked)')
on conflict (source) do update
set
  count = excluded.count,
  as_of = excluded.as_of,
  note = excluded.note;

-- Instagram baseline: the historical click count is not known yet.
-- Add a row later. Do not invent a number.
-- insert into public.click_baselines (source, count, as_of, note)
-- values ('instagram', <count>, date 'YYYY-MM-DD', 'Instagram');
