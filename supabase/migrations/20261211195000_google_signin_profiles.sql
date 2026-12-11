-- Google sign-in: let a new Google user get a profile with the side they chose.
-- NOT APPLIED. Review, then run in the Supabase SQL editor if you approve.
--
-- Why: the signup trigger below currently raises an error when a new user has
-- no role in their metadata. Email sign-up always sends a role, but Google
-- sign-in cannot, so without this change a first-time Google sign-in fails.
-- With this change the user is created without a profile, and the app then
-- calls ensure_profile() with the customer/mechanic side remembered before
-- the Google redirect. Email sign-up behaves exactly as before.

create or replace function public.uniqu3_create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text := new.raw_user_meta_data ->> 'role';
begin
  if requested_role is null then
    -- Social sign-in (Google). The app creates the profile with ensure_profile().
    return new;
  end if;
  if requested_role not in ('customer', 'mechanic') then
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

-- Creates the caller's profile once, with the chosen role. If a profile
-- already exists, it is left alone and its role is returned. Role can never
-- be changed afterwards (protect_profile_flags).
create or replace function public.ensure_profile(p_role text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  existing text;
  meta jsonb;
  user_email text;
begin
  if uid is null then
    raise exception 'not signed in';
  end if;
  select role into existing from public.profiles where id = uid;
  if existing is not null then
    return existing;
  end if;
  if p_role is null or p_role not in ('customer', 'mechanic') then
    raise exception 'role must be customer or mechanic';
  end if;
  select raw_user_meta_data, email into meta, user_email from auth.users where id = uid;
  insert into public.profiles (id, role, full_name, email)
  values (
    uid,
    p_role,
    nullif(btrim(coalesce(meta ->> 'full_name', meta ->> 'name', '')), ''),
    nullif(btrim(coalesce(user_email, '')), '')
  )
  on conflict (id) do nothing;
  select role into existing from public.profiles where id = uid;
  return existing;
end;
$$;

revoke all on function public.ensure_profile(text) from public, anon;
grant execute on function public.ensure_profile(text) to authenticated;
