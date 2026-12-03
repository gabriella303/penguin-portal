-- ============================================================
-- Update 7: let the invite-user Edge Function (service key) read and update people.
-- This project doesn't grant table access to the service role automatically.
-- Safe to run more than once.
-- ============================================================
grant usage on schema public to service_role;
grant select on public.companies to service_role;
grant select, insert, update, delete on public.profiles, public.memberships to service_role;
