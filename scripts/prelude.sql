-- Local stand-in for Supabase auth. Not applied to the hosted project.
-- The hosted project already has auth.users and auth.uid().

create schema if not exists auth;

create or replace function auth.uid()
returns uuid
language plpgsql
stable
as $$
declare
  sub text;
  claims text;
begin
  sub := nullif(current_setting('request.jwt.claim.sub', true), '');
  if sub is not null then
    return sub::uuid;
  end if;
  claims := nullif(current_setting('request.jwt.claims', true), '');
  if claims is null then
    return null;
  end if;
  return nullif(claims::jsonb ->> 'sub', '')::uuid;
exception
  when others then
    return null;
end;
$$;

create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  encrypted_password text,
  raw_user_meta_data jsonb not null default '{}'::jsonb,
  raw_app_meta_data jsonb not null default '{}'::jsonb,
  email_confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists auth.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  refresh_token text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists auth.flow_codes (
  code text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  code_challenge text,
  created_at timestamptz not null default now()
);

create table if not exists auth.local_mail (
  id bigint generated always as identity primary key,
  email text not null,
  link text not null,
  created_at timestamptz not null default now()
);

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin nobypassrls;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin nobypassrls;
  end if;
end
$$;

grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
