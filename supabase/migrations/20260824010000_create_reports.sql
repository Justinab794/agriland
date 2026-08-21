-- Phase 2F: reports (reactive moderation).
--
-- Creates `public.reports`, supporting both listing and user reports in one
-- table via `target_type` + two mutually-exclusive, real foreign keys
-- (rather than a bare untyped polymorphic id, or two separate report
-- tables). Does not touch `public.listings`, `public.listing_images`,
-- `public.saved_listings`, `public.profiles`, `public.enquiries`, or any
-- `auth.*` table.

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users (id) on delete cascade,

  target_type text not null check (target_type in ('listing', 'user')),
  listing_id uuid references public.listings (id) on delete cascade,
  reported_user_id uuid references auth.users (id) on delete cascade,

  reason text not null check (char_length(reason) between 1 and 1000),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  resolved_at timestamptz,
  resolved_by uuid references auth.users (id) on delete set null,

  created_at timestamptz not null default now(),

  constraint reports_target_matches_type check (
    (target_type = 'listing' and listing_id is not null and reported_user_id is null)
    or
    (target_type = 'user' and reported_user_id is not null and listing_id is null)
  )
);

comment on table public.reports is
  'A user reporting a listing or another user for reactive admin review — not a chat/appeal system. Exactly one of listing_id/reported_user_id is set, enforced by reports_target_matches_type.';
comment on column public.reports.status is
  'open: unreviewed. resolved: an admin took action (removed the listing / suspended the user). dismissed: an admin reviewed and decided no action was warranted.';
comment on column public.reports.resolved_by is
  'The admin who resolved/dismissed this report. Set null (not cascaded) if that admin''s account is ever deleted — the report''s resolution should still stand.';

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

-- One open report per reporter per target — prevents duplicate-report spam
-- against the same listing/user while still allowing a report against a
-- different target. Partial unique indexes (not a table-wide unique
-- constraint) since exactly one of the two target columns is ever set.
create unique index if not exists idx_reports_unique_listing_report
  on public.reports (reporter_id, listing_id) where target_type = 'listing';
create unique index if not exists idx_reports_unique_user_report
  on public.reports (reporter_id, reported_user_id) where target_type = 'user';

-- The admin dashboard's primary query: open reports, newest first.
create index if not exists idx_reports_status_created_at
  on public.reports (status, created_at desc);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.reports enable row level security;

-- The only policy on this table: a signed-in user may create a report only
-- as themselves — never on another user's behalf, never anonymously.
create policy "Users can create their own reports"
  on public.reports
  for insert
  to authenticated
  with check (reporter_id = auth.uid());

-- No SELECT, UPDATE, or DELETE policy exists for anon/authenticated at
-- all. That's deliberate, not an oversight: "users must not be able to
-- read other users' reports" and "normal users cannot change report
-- status" are both satisfied by there being no such access to grant.
-- Reading and resolving reports happens exclusively through the
-- service-role admin client (see src/lib/supabase/admin-client.ts) after
-- an application-level isCurrentUserAdmin() check — RLS itself cannot
-- express "admin" here, since a policy subquery against `public.admins`
-- would itself be blocked by that table's own (intentionally) empty RLS
-- for any non-service-role caller.

grant select, insert on public.reports to authenticated;
-- SELECT is granted for consistency with this project's explicit-grants
-- style, but yields nothing: RLS still blocks it with no SELECT policy.
