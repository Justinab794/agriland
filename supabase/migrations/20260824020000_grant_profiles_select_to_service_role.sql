-- Phase 2F fix: grant `service_role` SELECT on `public.profiles`.
--
-- Root cause: `getOpenReportsWithTargets()` (src/lib/admin/queries.ts) uses
-- the service-role admin client to resolve reporter/reported-user display
-- names via `public.profiles` when building the /admin reports list. That
-- table never had an explicit grant to `service_role` (none of this
-- project's migrations do — the intent was always to rely on Supabase's
-- default privileges for that role), and unlike `listings`/`admins`/
-- `suspended_users`/`reports`, `profiles` did not get that default grant in
-- this project. The result was `42501 permission denied for table
-- profiles`, causing the whole admin reports query to fail.
--
-- This is a privilege grant only — no RLS policy changes (RLS on
-- `profiles` is untouched; `service_role` already bypasses RLS by role
-- configuration, it simply couldn't reach the table's privilege check
-- beforehand), no schema changes, no changes to `public.reports`, no
-- changes to `anon`/`authenticated` privileges, and no other table is
-- touched.

grant select on public.profiles to service_role;
