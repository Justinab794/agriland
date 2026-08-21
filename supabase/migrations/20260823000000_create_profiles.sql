-- Phase 2E: profiles / owner identity.
--
-- Creates `public.profiles`, a 1:1 extension of `auth.users` holding only a
-- public display name. Does not touch `auth.users` itself (no trigger, no
-- change to that table) — a profile row is created lazily by the app the
-- first time a user saves a display name (see src/lib/profiles/queries.ts),
-- not automatically on signup.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text
    check (display_name is null or char_length(display_name) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is
  'Public-facing profile data for a user, extending auth.users 1:1. Only display_name today — never store private auth data here.';
comment on column public.profiles.display_name is
  'Public display name, shown as a listing owner''s name once they have at least one published listing (see RLS below). Null means the user has not set one yet.';

-- Reuse the generic trigger function created in Phase 2A rather than
-- writing a new one.
drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;

-- A user can read their own profile at any time, whether or not they've
-- published a listing yet.
create policy "Users can read their own profile"
  on public.profiles
  for select
  to authenticated
  using (id = auth.uid());

-- Public read, scoped to the minimum needed: a listing detail page needs to
-- show its owner's display name. Only rows belonging to someone who owns at
-- least one published listing are visible — a user who has never listed
-- anything has zero public profile exposure. Combined with the policy above
-- (both permissive SELECT policies for the same command are OR'd together),
-- an owner always sees their own profile regardless of this condition.
create policy "Public can read display names of listing owners"
  on public.profiles
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.listings l
      where l.owner_id = profiles.id
        and l.status = 'published'
    )
  );

-- A user may create only their own profile row (lazy upsert on first save
-- — see src/lib/profiles/queries.ts).
create policy "Users can create their own profile"
  on public.profiles
  for insert
  to authenticated
  with check (id = auth.uid());

-- A user may update only their own profile row.
create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- No DELETE policy: a profile has nothing meaningful to delete independent
-- of the user account itself — `on delete cascade` on `id` already removes
-- it if the auth user is ever deleted.

grant select, insert, update on public.profiles to authenticated;
grant select on public.profiles to anon;
