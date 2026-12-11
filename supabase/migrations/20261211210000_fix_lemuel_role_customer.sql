-- R11: set Lemuel's profile role to 'customer'.
-- Account: c36c753b-8816-47bd-bd48-7ad435e82e8a (uniqu3automotive@gmail.com),
-- created from the CUSTOMER create-account form but saved with role 'mechanic'.
--
-- protect_profile_flags() blocks every role change ("role cannot be changed"),
-- including from the SQL editor. This migration, in ONE transaction:
--   1. disables only that trigger on public.profiles,
--   2. updates role to 'customer' for that one user id only (and only if it is
--      currently 'mechanic'),
--   3. re-enables the trigger, so role protection stays in place.
-- If anything fails, the whole transaction rolls back and the trigger is not
-- left disabled. No other rows, triggers, or functions are changed.

begin;

alter table public.profiles disable trigger uniqu3_protect_profile_flags;

update public.profiles
   set role = 'customer'
 where id = 'c36c753b-8816-47bd-bd48-7ad435e82e8a'
   and role = 'mechanic';

alter table public.profiles enable trigger uniqu3_protect_profile_flags;

commit;

-- Check afterwards (read-only):
--   select id, email, role, is_admin from public.profiles
--    where id = 'c36c753b-8816-47bd-bd48-7ad435e82e8a';
--   select tgname, tgenabled from pg_trigger
--    where tgrelid = 'public.profiles'::regclass and not tgisinternal;
-- tgenabled should be 'O' (enabled) for the protect trigger.
