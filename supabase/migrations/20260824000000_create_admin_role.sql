-- Phase 2F: admin role + application-level user suspension.
--
-- Creates `public.admins` and `public.suspended_users`. Does not touch
-- `public.listings`, `public.listing_images`, `public.saved_listings`,
-- `public.profiles`, `public.enquiries`, or any `auth.*` table.

create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

comment on table public.admins is
  'Admin membership. No code path creates a row here — the first (and every) admin is added manually via the Supabase Dashboard SQL Editor, using a real auth.users id.';

alter table public.admins enable row level security;

-- Deliberately zero policies and zero grants to anon/authenticated. With
-- RLS enabled and no permissive policy, this table is completely
-- unreachable via the normal PostgREST API for any session — admin or
-- not. Only the service-role client (which bypasses RLS entirely, see
-- src/lib/supabase/admin-client.ts) can read it. This is intentional:
-- "admin membership must not be publicly readable" and "a normal
-- authenticated user must not be able to insert/update/delete their own
-- admin membership" are both satisfied by having no such access to grant,
-- rather than a narrower policy that tries to allow some cases.

create table if not exists public.suspended_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  suspended_by uuid references auth.users (id) on delete set null,
  reason text,
  created_at timestamptz not null default now()
);

comment on table public.suspended_users is
  'Application-level suspension only — auth.users is never modified and Supabase Auth''s own ban mechanism is never used. A suspended user can still sign in and browse; specific Server Actions (see src/lib/listings/actions.ts, enquiry-actions.ts) check this table before allowing a write.';
comment on column public.suspended_users.suspended_by is
  'The admin who suspended this user. Set null (not cascaded) if that admin''s account is ever deleted — the suspension itself should still stand.';

alter table public.suspended_users enable row level security;

-- Same reasoning as admins: no policies, no grants to anon/authenticated.
-- Only the admin client can read or write it.
