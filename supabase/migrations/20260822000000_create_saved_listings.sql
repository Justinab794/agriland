-- Phase 2D: real saved/bookmarked listings.
--
-- Creates `public.saved_listings`, replacing the old device-only
-- (localStorage) bookmark persistence for real listings. Does not touch
-- `public.listings`, `public.listing_images`, the `listing-images` storage
-- bucket, or any `auth.*` table.

create table if not exists public.saved_listings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  listing_id uuid not null references public.listings (id) on delete cascade,
  created_at timestamptz not null default now(),

  -- A user can save a given listing at most once. The app's own
  -- save/unsave actions are idempotent against this (see
  -- src/lib/listings/queries.ts), but the constraint is what actually
  -- prevents a duplicate row, not just the application layer.
  unique (user_id, listing_id)
);

comment on table public.saved_listings is
  'A user bookmarking a listing for later. One row per (user, listing) — see the unique constraint.';

-- ---------------------------------------------------------------------------
-- Indexes
--
-- The unique constraint above already creates a composite index usable for
-- exact (user_id, listing_id) lookups (save/unsave). A separate index on
-- listing_id alone supports "how many people saved this listing" style
-- queries later without a full scan.
-- ---------------------------------------------------------------------------

create index if not exists idx_saved_listings_user_id_created_at
  on public.saved_listings (user_id, created_at desc);
create index if not exists idx_saved_listings_listing_id
  on public.saved_listings (listing_id);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.saved_listings enable row level security;

-- A user may read only their own saved-listing rows — never another user's.
create policy "Users can read their own saved listings"
  on public.saved_listings
  for select
  to authenticated
  using (user_id = auth.uid());

-- A user may save a listing only for themselves, never on another user's behalf.
create policy "Users can save listings for themselves"
  on public.saved_listings
  for insert
  to authenticated
  with check (user_id = auth.uid());

-- A user may unsave only their own saved-listing rows.
create policy "Users can remove their own saved listings"
  on public.saved_listings
  for delete
  to authenticated
  using (user_id = auth.uid());

-- No UPDATE policy: a saved-listing row has nothing meaningful to update
-- (it's either saved or not) — unsave-then-resave is the correct operation,
-- not an edit.

-- No anonymous access at all: signed-out visitors can neither read nor
-- write saved listings (matches "Logged out: do not save anything").

grant select, insert, delete on public.saved_listings to authenticated;
