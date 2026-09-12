-- Pre-launch admin foundation, Part 1: fix missing service_role grants.
--
-- The pre-launch audit found that `SUPABASE_SECRET_KEY` (the `service_role`
-- Postgres role used exclusively by `src/lib/supabase/admin-client.ts`) gets
-- a genuine Postgres "permission denied for table X" error — not an RLS
-- rejection — on every table below. `public.listings`, `public.profiles`,
-- `public.reports`, `public.admins`, and `public.suspended_users` already
-- work correctly for `service_role` (confirmed live), so this migration
-- touches ONLY the tables actually confirmed broken.
--
-- This is additive-only: plain `GRANT` statements, safe to re-run (GRANT
-- never errors if the privilege already exists), zero RLS/policy changes,
-- zero changes to `anon`/`authenticated` privileges. `service_role` already
-- bypasses RLS by role attribute — these grants only clear the separate,
-- more basic "is this role allowed to touch this table at all" check that
-- Postgres enforces independently of RLS.
--
-- Privilege level per table is scoped to what the admin dashboard (this
-- batch) and the existing admin code actually do, not a blanket ALL:
--   - Tables the admin dashboard browses AND mutates (archive/restore/
--     hide/permanently delete): SELECT, UPDATE, DELETE. No INSERT — no
--     admin code path ever creates a listing/product/equipment/service
--     row on a user's behalf.
--   - Image tables: SELECT (to read URLs for Storage cleanup before a
--     parent-row delete) and DELETE (explicit cleanup where useful) — no
--     UPDATE, admin never reorders vendor/owner photos.
--   - Reference/category tables and read-only context tables (categories,
--     vendor profiles, saved-items, conversations, messages, enquiries):
--     SELECT only — the admin dashboard only ever displays this data in
--     this batch, never mutates it.
--
-- Does NOT touch `public.listings`, `public.profiles`, `public.reports`,
-- `public.admins`, `public.suspended_users`, or any RLS policy anywhere.

grant select, update, delete on public.products to service_role;
grant select, delete on public.product_images to service_role;
grant select on public.product_categories to service_role;
grant select on public.vendor_profiles to service_role;

grant select, update, delete on public.equipment_services to service_role;
grant select, delete on public.equipment_service_images to service_role;
grant select on public.equipment_service_categories to service_role;

grant select, delete on public.listing_images to service_role;

grant select on public.saved_listings to service_role;
grant select on public.saved_products to service_role;
grant select on public.saved_equipment_services to service_role;

grant select on public.conversations to service_role;
grant select on public.messages to service_role;

grant select on public.enquiries to service_role;
