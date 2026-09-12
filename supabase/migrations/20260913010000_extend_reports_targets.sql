-- Pre-launch admin foundation, Part 2: extend public.reports to support
-- product and equipment/service targets, alongside the existing listing/
-- user targets.
--
-- Purely additive: two new nullable FK columns, a widened `target_type`
-- CHECK, a widened "exactly one target" constraint, and two new partial
-- unique indexes mirroring the existing ones. Every existing row (which
-- only ever has `listing_id`/`reported_user_id` set, never the two new
-- columns) automatically satisfies the new, wider constraint — nothing is
-- deleted, modified, or re-validated destructively. No RLS policy changes:
-- the existing "insert as self only, no client SELECT/UPDATE" policy
-- already covers every target type correctly (see that policy's own
-- comment in the original migration for why admin access goes through the
-- service-role client instead, unaffected by this change).

alter table public.reports
  drop constraint if exists reports_target_matches_type;

-- The original `target_type text not null check (target_type in
-- ('listing', 'user'))` was written inline on the column, so Postgres
-- auto-generated its name (conventionally `reports_target_type_check`,
-- but this looks it up dynamically instead of hardcoding that guess — a
-- wrong guess here would silently leave the old, narrower CHECK in place
-- alongside a new one, and both must pass, permanently blocking every
-- product/equipment_service report despite the rest of this migration).
do $$
declare
  old_constraint_name text;
begin
  select con.conname into old_constraint_name
  from pg_constraint con
  join pg_class rel on rel.oid = con.conrelid
  join pg_namespace nsp on nsp.oid = rel.relnamespace
  where nsp.nspname = 'public'
    and rel.relname = 'reports'
    and con.contype = 'c'
    and pg_get_constraintdef(con.oid) ilike '%target_type%'
    and pg_get_constraintdef(con.oid) not ilike '%listing_id%'
    and pg_get_constraintdef(con.oid) not ilike '%reported_user_id%'
  limit 1;

  if old_constraint_name is not null then
    execute format('alter table public.reports drop constraint %I', old_constraint_name);
  end if;
end $$;

alter table public.reports
  add constraint reports_target_type_check
    check (target_type in ('listing', 'product', 'equipment_service', 'user'));

alter table public.reports
  add column if not exists product_id uuid references public.products (id) on delete cascade,
  add column if not exists equipment_service_id uuid references public.equipment_services (id) on delete cascade;

comment on column public.reports.product_id is
  'Populated only when target_type = ''product''. Mutually exclusive with listing_id/equipment_service_id/reported_user_id — see reports_target_matches_type.';
comment on column public.reports.equipment_service_id is
  'Populated only when target_type = ''equipment_service''. Mutually exclusive with listing_id/product_id/reported_user_id — see reports_target_matches_type.';

-- Exactly one of the four target columns is ever set, matching
-- target_type — the same "exactly one, not merely at-most-one" rule the
-- original constraint enforced, now generalized to four columns instead of
-- two. A report always has a target; unlike messages.listing_id/product_id
-- (which are optional context on an otherwise-valid message), a report
-- with no target at all is not a meaningful row.
alter table public.reports
  add constraint reports_target_matches_type
    check (
      (target_type = 'listing' and listing_id is not null and product_id is null and equipment_service_id is null and reported_user_id is null)
      or
      (target_type = 'product' and product_id is not null and listing_id is null and equipment_service_id is null and reported_user_id is null)
      or
      (target_type = 'equipment_service' and equipment_service_id is not null and listing_id is null and product_id is null and reported_user_id is null)
      or
      (target_type = 'user' and reported_user_id is not null and listing_id is null and product_id is null and equipment_service_id is null)
    );

create unique index if not exists idx_reports_unique_product_report
  on public.reports (reporter_id, product_id) where target_type = 'product';
create unique index if not exists idx_reports_unique_equipment_service_report
  on public.reports (reporter_id, equipment_service_id) where target_type = 'equipment_service';

create index if not exists idx_reports_product_id on public.reports (product_id) where product_id is not null;
create index if not exists idx_reports_equipment_service_id on public.reports (equipment_service_id) where equipment_service_id is not null;
