-- Anonymous page views and owner-only baselines / stats.
-- No IP address, no account id, no full referrer URL.

create table if not exists public.page_visits (
  id bigint generated always as identity primary key,
  path text not null,
  referrer_domain text,
  visitor_id uuid not null,
  source text not null,
  created_at timestamptz not null default now(),
  constraint page_visits_path_chk check (
    char_length(path) between 1 and 200
    and path ~ '^/[A-Za-z0-9/_\-]*$'
    and position('?' in path) = 0
    and position('#' in path) = 0
  ),
  constraint page_visits_referrer_chk check (
    referrer_domain is null
    or (
      char_length(referrer_domain) between 1 and 253
      and referrer_domain ~ '^[a-z0-9.-]+$'
      and referrer_domain !~ '^[0-9.]+$'
      and position('/' in referrer_domain) = 0
      and position('?' in referrer_domain) = 0
      and position('@' in referrer_domain) = 0
    )
  ),
  constraint page_visits_source_chk check (
    source ~ '^[a-z0-9][a-z0-9._-]{0,39}$'
    and source !~ '^[0-9.]+$'
  )
);

create index if not exists page_visits_created_idx on public.page_visits (created_at);
create index if not exists page_visits_source_idx on public.page_visits (source, created_at);

alter table public.page_visits enable row level security;
alter table public.page_visits force row level security;

revoke all on public.page_visits from public, anon, authenticated;
grant insert (path, referrer_domain, visitor_id, source) on public.page_visits to anon;
grant usage, select on sequence public.page_visits_id_seq to anon;

drop policy if exists "anon inserts page visits" on public.page_visits;
create policy "anon inserts page visits"
  on public.page_visits for insert to anon
  with check (true);

-- No select, update, or delete policy. Public reads are denied.

create table if not exists public.click_baselines (
  source text primary key,
  count integer not null check (count >= 0),
  as_of date not null,
  note text not null,
  constraint click_baselines_source_chk check (source ~ '^[a-z0-9][a-z0-9._-]{0,39}$')
);

alter table public.click_baselines enable row level security;
alter table public.click_baselines force row level security;
revoke all on public.click_baselines from public, anon, authenticated;
-- No policies. Only the database owner (SQL editor) and security-definer stats can read this.

create or replace view public.page_visit_counts
with (security_invoker = true) as
select
  (created_at at time zone 'utc')::date as day,
  path,
  source,
  count(*)::bigint as visits,
  count(distinct visitor_id)::bigint as unique_visitors
from public.page_visits
group by 1, 2, 3;

revoke all on public.page_visit_counts from public, anon, authenticated;

create or replace function public.visit_window(p_since timestamptz)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'visits', (
      select count(*)
      from public.page_visits v
      where p_since is null or v.created_at >= p_since
    ),
    'unique_visitors', (
      select count(distinct v.visitor_id)
      from public.page_visits v
      where p_since is null or v.created_at >= p_since
    ),
    'by_source', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'source', s.source,
          'visits', s.visits,
          'unique_visitors', s.unique_visitors
        )
        order by s.visits desc, s.source
      )
      from (
        select source, count(*) as visits, count(distinct visitor_id) as unique_visitors
        from public.page_visits
        where p_since is null or created_at >= p_since
        group by source
      ) s
    ), '[]'::jsonb)
  );
$$;

create or replace function public.owner_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  utc_day timestamptz := date_trunc('day', now() at time zone 'utc') at time zone 'utc';
begin
  if auth.uid() is null or not coalesce(
    (select p.is_admin from public.profiles p where p.id = auth.uid()),
    false
  ) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'periods', jsonb_build_object(
      'today', public.visit_window(utc_day),
      'last_7_days', public.visit_window(now() - interval '7 days'),
      'last_30_days', public.visit_window(now() - interval '30 days'),
      'all_time', public.visit_window(null)
    ),
    'signups_by_role', coalesce((
      select jsonb_agg(jsonb_build_object('role', role, 'count', count) order by role)
      from (
        select role, count(*) as count
        from public.profiles
        group by role
      ) r
    ), '[]'::jsonb),
    'zip_interest', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'zip', zip,
          'status', status_at_signup,
          'count', count
        )
        order by count desc, zip
      )
      from (
        select zip, status_at_signup, count(*) as count
        from public.zip_interest
        group by zip, status_at_signup
      ) z
    ), '[]'::jsonb),
    'leads_by_zip', coalesce((
      select jsonb_agg(jsonb_build_object('zip', zip, 'count', count) order by count desc, zip)
      from (
        select zip, count(*) as count
        from public.profiles
        where zip is not null
        group by zip
      ) z
    ), '[]'::jsonb),
    'leads_by_city', coalesce((
      select jsonb_agg(
        jsonb_build_object('city', city, 'state', state, 'count', count)
        order by count desc, city
      )
      from (
        select city, state, count(*) as count
        from public.profiles
        where city is not null
        group by city, state
      ) c
    ), '[]'::jsonb),
    'leads_by_state', coalesce((
      select jsonb_agg(jsonb_build_object('state', state, 'count', count) order by count desc, state)
      from (
        select state, count(*) as count
        from public.profiles
        where state is not null
        group by state
      ) s
    ), '[]'::jsonb),
    'baselines', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'source', source,
          'count', count,
          'as_of', as_of,
          'note', note
        )
        order by note
      )
      from public.click_baselines
    ), '[]'::jsonb),
    'counted_only', (select count(*) from public.page_visits),
    'baseline_total', (select coalesce(sum(count), 0) from public.click_baselines),
    'combined_total', (
      select (select count(*) from public.page_visits)
        + (select coalesce(sum(count), 0) from public.click_baselines)
    )
  );
end;
$$;

create or replace function public.owner_leads()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not coalesce(
    (select p.is_admin from public.profiles p where p.id = auth.uid()),
    false
  ) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'full_name', full_name,
        'role', role,
        'phone', phone,
        'email', email,
        'city', city,
        'state', state,
        'zip', zip,
        'created_at', created_at,
        'marketing_opt_in', marketing_opt_in
      )
      order by created_at desc
    )
    from public.profiles
  ), '[]'::jsonb);
end;
$$;

create table if not exists public.heartbeat (
  id integer primary key,
  ok boolean not null default true
);

insert into public.heartbeat (id, ok)
values (1, true)
on conflict (id) do update set ok = excluded.ok;

alter table public.heartbeat enable row level security;
alter table public.heartbeat force row level security;

revoke all on public.heartbeat from public, anon, authenticated;
grant select on public.heartbeat to anon, authenticated;

drop policy if exists "public read heartbeat" on public.heartbeat;
create policy "public read heartbeat"
  on public.heartbeat for select to anon, authenticated
  using (true);

revoke all on function public.visit_window(timestamptz) from public, anon, authenticated;
revoke all on function public.owner_stats() from public, anon;
revoke all on function public.owner_leads() from public, anon;
grant execute on function public.owner_stats() to authenticated;
grant execute on function public.owner_leads() to authenticated;
