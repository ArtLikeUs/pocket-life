-- Seed: one league + promote the admin user.
--
-- Run AFTER creating your admin user in Supabase Auth (Authentication -> Users).
-- Steps:
--   1. Create user beholdalu@gmail.com in the dashboard.
--   2. Run this file (Supabase SQL editor or `supabase db reset` if linked).
--
-- The league is idempotent; the admin promotion matches by email.

insert into public.leagues (name, season)
select 'Grant Street Basketball League', '2026'
where not exists (select 1 from public.leagues);

-- Promote the admin (safe no-op if the user hasn't been created yet).
update public.profiles p
set role = 'admin', display_name = coalesce(p.display_name, 'League Admin')
from auth.users u
where u.id = p.id
  and u.email = 'beholdalu@gmail.com';
