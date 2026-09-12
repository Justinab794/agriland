-- Agri Products & Prices UX revision: vendor store details (additive).
--
-- Adds `store_address` and `gstin` to `public.vendor_profiles` (see
-- 20260829000000_create_agri_products_foundation.sql) so a vendor can
-- optionally describe where their store/business is and, if they have one,
-- their GSTIN — both purely vendor-supplied display information, never
-- verified by AgriLand and never a precondition for listing a product.
-- Does not touch any other table, does not alter or recreate any existing
-- column, and does not modify the original foundation migration in any way.

alter table public.vendor_profiles
  add column if not exists store_address text
    check (store_address is null or char_length(store_address) <= 300),
  add column if not exists gstin text
    check (gstin is null or char_length(gstin) <= 20);

comment on column public.vendor_profiles.store_address is
  'Optional, vendor-supplied free-text store/business address or location description. Never verified — display information only, not a shipping/geocoding field.';
comment on column public.vendor_profiles.gstin is
  'Optional, vendor-supplied GSTIN, shown only if the vendor entered one. Never verified by AgriLand and never required to list a product — a display field, not a verified business credential. See docs/DATABASE.md.';

-- Column-scoped grants, additive to the ones already granted in the
-- foundation migration — Postgres column privileges accumulate across
-- GRANT statements naming the same table/role, so this does not need to
-- (and does not) repeat or replace that earlier grant.
-- is_verified/subscription_tier/subscription_expires_at remain untouched
-- and ungrantable to `authenticated`, exactly as in the foundation
-- migration — a vendor still cannot self-set any of those three columns.
grant insert (store_address, gstin) on public.vendor_profiles to authenticated;
grant update (store_address, gstin) on public.vendor_profiles to authenticated;
