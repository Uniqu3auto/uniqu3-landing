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
