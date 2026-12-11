-- UNIQU3 MVP schema for the Supabase SQL editor.
-- Idempotent: safe to run again. Uses auth.users, which already exists on Supabase.
-- service_areas is left empty on purpose. There are no live or expanding ZIPs.
-- Includes the family_friends tracked baseline. Does not invent an Instagram number.

grant usage on schema public to anon, authenticated;

-- UNIQU3 accounts, service areas, and ZIP interest.
-- service_areas is intentionally empty: there are no live or expanding ZIPs yet.

create table if not exists public.waitlist (
  id bigint generated always as identity primary key,
  email text not null unique,
  role text not null check (role in ('customer', 'mechanic')),
  zip text,
  joined_at timestamptz not null default now()
);

alter table public.waitlist enable row level security;
revoke all on public.waitlist from anon, authenticated;
grant insert on public.waitlist to anon;
grant usage, select on sequence public.waitlist_id_seq to anon;
drop policy if exists "Anyone can join the waitlist" on public.waitlist;
create policy "Anyone can join the waitlist"
  on public.waitlist for insert to anon
  with check (true);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('customer', 'mechanic')),
  full_name text,
  email text,
  phone text,
  street text,
  apt text,
  city text,
  state text,
  zip text,
  marketing_opt_in boolean not null default false,
  years_experience integer,
  services text[],
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_zip_chk check (zip is null or zip ~ '^[0-9]{5}$'),
  constraint profiles_state_chk check (state is null or state ~ '^[A-Z]{2}$'),
  constraint profiles_years_chk check (
    years_experience is null or years_experience between 0 and 60
  )
);

create table if not exists public.service_areas (
  zip text primary key,
  status text not null check (status in ('live', 'expanding'))
);

-- No seed rows. A missing ZIP is not available.

create table if not exists public.zip_interest (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('customer', 'mechanic')),
  zip text not null check (zip ~ '^[0-9]{5}$'),
  status_at_signup text not null check (status_at_signup in ('live', 'expanding', 'not_available')),
  created_at timestamptz not null default now()
);

create index if not exists zip_interest_user_idx on public.zip_interest (user_id);
create index if not exists zip_interest_zip_idx on public.zip_interest (zip);

create or replace function public.uniqu3_create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text := new.raw_user_meta_data ->> 'role';
begin
  if requested_role is null or requested_role not in ('customer', 'mechanic') then
    raise exception 'signup role must be customer or mechanic';
  end if;

  insert into public.profiles (id, role, full_name, email, phone)
  values (
    new.id,
    requested_role,
    nullif(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''),
    nullif(btrim(coalesce(new.email, '')), ''),
    nullif(btrim(coalesce(new.raw_user_meta_data ->> 'phone', '')), '')
  );
  return new;
end;
$$;

drop trigger if exists uniqu3_profiles_on_signup on auth.users;
create trigger uniqu3_profiles_on_signup
  after insert on auth.users
  for each row execute function public.uniqu3_create_profile_for_new_user();

create or replace function public.protect_profile_flags()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' then
    if new.role is distinct from old.role then
      raise exception 'role cannot be changed';
    end if;
    if new.id is distinct from old.id then
      raise exception 'id cannot be changed';
    end if;
    if new.is_admin is distinct from old.is_admin
       and current_user not in ('postgres', 'supabase_admin', 'ubuntu') then
      raise exception 'is_admin cannot be changed here';
    end if;
    new.updated_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists uniqu3_protect_profile_flags on public.profiles;
create trigger uniqu3_protect_profile_flags
  before update on public.profiles
  for each row execute function public.protect_profile_flags();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select p.is_admin from public.profiles p where p.id = auth.uid()),
    false
  );
$$;

alter table public.profiles enable row level security;
alter table public.profiles force row level security;
alter table public.service_areas enable row level security;
alter table public.service_areas force row level security;
alter table public.zip_interest enable row level security;
alter table public.zip_interest force row level security;

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (
  full_name, email, phone, street, apt, city, state, zip,
  marketing_opt_in, years_experience, services
) on public.profiles to authenticated;

drop policy if exists "read own or admin profile" on public.profiles;
create policy "read own or admin profile"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "update own profile" on public.profiles;
create policy "update own profile"
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

revoke all on public.service_areas from anon, authenticated;
grant select on public.service_areas to authenticated;

drop policy if exists "read service areas" on public.service_areas;
create policy "read service areas"
  on public.service_areas for select to authenticated
  using (true);

revoke all on public.zip_interest from anon, authenticated;
grant select, insert on public.zip_interest to authenticated;
grant usage, select on sequence public.zip_interest_id_seq to authenticated;

drop policy if exists "read own zip interest" on public.zip_interest;
create policy "read own zip interest"
  on public.zip_interest for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "insert own zip interest" on public.zip_interest;
create policy "insert own zip interest"
  on public.zip_interest for insert to authenticated
  with check (
    user_id = auth.uid()
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

create or replace function public.save_location(
  p_zip text,
  p_street text,
  p_apt text,
  p_city text,
  p_state text,
  p_opt_in boolean,
  p_years integer,
  p_services text[]
) returns text
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_role text;
  v_status text;
  v_state text;
  allowed text[] := array[
    'Brakes', 'Batteries', 'Diagnostics', 'Suspension', 'Steering', 'Starters',
    'Alternators', 'Cooling systems', 'Electrical', 'AC / Heat', 'Engine repair',
    'Transmission', 'Maintenance'
  ];
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  if p_zip is null or p_zip !~ '^[0-9]{5}$' then
    raise exception 'Enter a 5-digit US ZIP code';
  end if;
  if p_street is null or char_length(btrim(p_street)) < 2 then
    raise exception 'Enter a street address';
  end if;
  if p_city is null or char_length(btrim(p_city)) < 2 then
    raise exception 'Enter a city';
  end if;

  v_state := upper(btrim(coalesce(p_state, '')));
  if v_state !~ '^[A-Z]{2}$' then
    raise exception 'Enter a 2-letter state';
  end if;
  if p_years is not null and (p_years < 0 or p_years > 60) then
    raise exception 'Years of experience must be between 0 and 60';
  end if;
  if p_services is not null and exists (
    select 1 from unnest(p_services) as offered
    where not (offered = any (allowed))
  ) then
    raise exception 'Unknown service';
  end if;

  select role into v_role from public.profiles where id = auth.uid();
  if v_role is null then
    raise exception 'profile not found';
  end if;

  select sa.status into v_status
  from public.service_areas sa
  where sa.zip = p_zip;

  if v_status is null or v_status not in ('live', 'expanding') then
    v_status := 'not_available';
  end if;

  update public.profiles
  set
    street = btrim(p_street),
    apt = nullif(btrim(coalesce(p_apt, '')), ''),
    city = btrim(p_city),
    state = v_state,
    zip = p_zip,
    marketing_opt_in = coalesce(p_opt_in, false),
    years_experience = case when v_role = 'mechanic' then p_years else null end,
    services = case when v_role = 'mechanic' then p_services else null end
  where id = auth.uid();

  insert into public.zip_interest (user_id, role, zip, status_at_signup)
  values (auth.uid(), v_role, p_zip, v_status);

  return v_status;
end;
$$;

revoke all on function public.save_location(text, text, text, text, text, boolean, integer, text[]) from public, anon;
grant execute on function public.save_location(text, text, text, text, text, boolean, integer, text[]) to authenticated;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;


-- Bookings are rejected unless the customer's saved ZIP and the booking ZIP are live.

create table if not exists public.bookings (
  id bigint generated always as identity primary key,
  customer_id uuid not null references public.profiles (id) on delete cascade,
  zip text not null check (zip ~ '^[0-9]{5}$'),
  note text,
  created_at timestamptz not null default now()
);

create or replace function public.zip_is_live(p_zip text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.service_areas
    where zip = p_zip and status = 'live'
  );
$$;

alter table public.bookings enable row level security;
alter table public.bookings force row level security;

revoke all on public.bookings from anon, authenticated;
grant select, insert on public.bookings to authenticated;
grant usage, select on sequence public.bookings_id_seq to authenticated;

drop policy if exists "read own bookings" on public.bookings;
create policy "read own bookings"
  on public.bookings for select to authenticated
  using (customer_id = auth.uid() or public.is_admin());

drop policy if exists "customers book only in a live zip" on public.bookings;
create policy "customers book only in a live zip"
  on public.bookings for insert to authenticated
  with check (
    customer_id = auth.uid()
    and (select p.role from public.profiles p where p.id = auth.uid()) = 'customer'
    and public.zip_is_live(zip)
    and public.zip_is_live((select p.zip from public.profiles p where p.id = auth.uid()))
  );

revoke all on function public.zip_is_live(text) from public;
grant execute on function public.zip_is_live(text) to anon, authenticated;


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
