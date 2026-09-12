-- Pre-launch admin foundation, fix: grant service_role DELETE on
-- public.listings. Confirmed root cause of the Admin -> Land -> Delete
-- Permanently failure (Postgres 42501 "permission denied for table
-- listings") — service_role already has SELECT/UPDATE on this table, but
-- was never granted DELETE, since no code path attempted a hard delete of
-- a listing before the admin permanent-delete feature.
--
-- Purely additive: a single GRANT, no RLS change, no FK change, no
-- application code change.

grant delete on table public.listings to service_role;
