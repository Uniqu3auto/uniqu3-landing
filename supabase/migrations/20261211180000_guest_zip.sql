-- Guest ZIP check for visitors who tap "Browse without signing in" on the splash.
-- NOT APPLIED YET. Run this in the Supabase SQL editor for project mfulqwlmodtgbbddbjzv.
--
-- Adds:
--   * public.guest_zip_interest: anonymous ZIP interest (no account, no name, no contact).
--   * public.save_guest_zip(p_zip): callable by guests. Returns live / expanding /
--     not_available and saves the ZIP and its status anonymously.
-- Guests still cannot read service areas, guest interest, or any stats.
-- Booking still requires an account (bookings policies are unchanged).

create table if not exists public.guest_zip_interest (
  id bigint generated always as identity primary key,
  zip text not null check (zip ~ '^[0-9]{5}$'),
  status_at_check text not null check (status_at_check in ('live', 'expanding', 'not_available')),
  created_at timestamptz not null default now()
);

create index if not exists guest_zip_interest_zip_idx on public.guest_zip_interest (zip);

alter table public.guest_zip_interest enable row level security;
alter table public.guest_zip_interest force row level security;

-- No direct table access for anyone using the public keys. Writes go through
-- save_guest_zip(); reads are only possible for the owner through a
-- security definer function (none added here yet).
revoke all on public.guest_zip_interest from public, anon, authenticated;

create or replace function public.save_guest_zip(p_zip text)
returns text
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_status text;
begin
  if p_zip is null or p_zip !~ '^[0-9]{5}$' then
    raise exception 'Enter a 5-digit ZIP code';
  end if;

  select sa.status into v_status
  from public.service_areas sa
  where sa.zip = p_zip;

  if v_status is null or v_status not in ('live', 'expanding') then
    v_status := 'not_available';
  end if;

  insert into public.guest_zip_interest (zip, status_at_check)
  values (p_zip, v_status);

  return v_status;
end;
$$;

revoke all on function public.save_guest_zip(text) from public;
grant execute on function public.save_guest_zip(text) to anon, authenticated;
