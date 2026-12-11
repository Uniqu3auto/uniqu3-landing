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
