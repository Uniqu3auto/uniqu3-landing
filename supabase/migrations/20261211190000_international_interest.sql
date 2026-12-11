-- Interest from visitors outside the United States.
-- NOT APPLIED YET. Run this in the Supabase SQL editor for project mfulqwlmodtgbbddbjzv.
--
-- Adds:
--   * public.international_interest: country, postal code, role/interest,
--     account id when signed in (null for guests), timestamp.
--   * public.save_international_interest(...): callable by guests and signed-in users.
--   * public.owner_international_interest(): owner-only (is_admin) counts by country.
-- Nobody using the public keys can read the table directly.

create table if not exists public.international_interest (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  country_code text not null check (country_code ~ '^[A-Z]{2}$' and country_code <> 'US'),
  country_name text not null check (char_length(country_name) between 1 and 80),
  postal_code text not null check (char_length(btrim(postal_code)) between 1 and 20),
  role text not null check (role in ('customer', 'mechanic', 'guest')),
  created_at timestamptz not null default now()
);

create index if not exists international_interest_country_idx
  on public.international_interest (country_code, created_at);

alter table public.international_interest enable row level security;
alter table public.international_interest force row level security;

revoke all on public.international_interest from public, anon, authenticated;

create or replace function public.save_international_interest(
  p_country_code text,
  p_country_name text,
  p_postal_code text,
  p_role text
)
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_code text := upper(btrim(coalesce(p_country_code, '')));
  v_role text := lower(btrim(coalesce(p_role, 'guest')));
begin
  if v_code !~ '^[A-Z]{2}$' or v_code = 'US' then
    raise exception 'Choose a country outside the United States';
  end if;
  if p_postal_code is null or char_length(btrim(p_postal_code)) not between 1 and 20 then
    raise exception 'Enter your postal code';
  end if;
  if v_role not in ('customer', 'mechanic', 'guest') then
    v_role := 'guest';
  end if;

  insert into public.international_interest (user_id, country_code, country_name, postal_code, role)
  values (
    auth.uid(),
    v_code,
    left(btrim(coalesce(nullif(p_country_name, ''), v_code)), 80),
    btrim(p_postal_code),
    v_role
  );
end;
$$;

revoke all on function public.save_international_interest(text, text, text, text) from public;
grant execute on function public.save_international_interest(text, text, text, text) to anon, authenticated;

create or replace function public.owner_international_interest()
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
        'country_code', country_code,
        'country', country_name,
        'count', count,
        'signed_in', signed_in
      )
      order by count desc, country_name
    )
    from (
      select country_code, max(country_name) as country_name, count(*) as count,
             count(user_id) as signed_in
      from public.international_interest
      group by country_code
    ) c
  ), '[]'::jsonb);
end;
$$;

revoke all on function public.owner_international_interest() from public, anon;
grant execute on function public.owner_international_interest() to authenticated;
