-- Phase 2A: real listings database foundation.
--
-- Creates `public.listings` and `public.listing_images`, both with Row Level
-- Security enabled from the moment they're created (see docs/DATABASE.md).
-- Does not touch `auth.*`, does not drop or alter any existing table, and is
-- safe to run once against a fresh `agriland-india` project.
--
-- Enum-like columns (deal_type, land_type, price_unit, status) use text +
-- CHECK constraints rather than Postgres ENUM types, so adding a new value
-- later is a plain constraint change instead of an ALTER TYPE migration.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- listings
-- ---------------------------------------------------------------------------

create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),

  -- Ownership. Deleting a Supabase Auth user removes their listings; there is
  -- no "orphaned listing" state to moderate.
  owner_id uuid not null references auth.users (id) on delete cascade,

  title text not null check (char_length(title) between 1 and 200),
  description text not null default '',

  deal_type text not null check (deal_type in ('sale', 'rent', 'lease')),
  land_type text not null
    check (land_type in ('agricultural', 'farmland', 'plantation', 'orchard')),

  state text not null check (char_length(state) > 0),
  district text not null check (char_length(district) > 0),
  village text,
  locality text,

  acreage numeric(10, 2) not null check (acreage > 0),

  price numeric(14, 2) not null check (price >= 0),
  price_unit text not null default 'total'
    check (price_unit in ('total', 'per_year', 'per_month', 'per_acre')),

  latitude numeric(9, 6) check (latitude between -90 and 90),
  longitude numeric(9, 6) check (longitude between -180 and 180),

  -- No admin panel yet (see CLAUDE.md), but the status column exists from
  -- day one so a future admin can suspend/remove a listing without a schema
  -- change. V1 still publishes immediately on submission — Phase 2B's
  -- listing-creation form is responsible for inserting rows with
  -- status = 'published' directly, not for building an approval queue.
  status text not null default 'draft'
    check (status in ('draft', 'pending', 'published', 'rejected', 'archived')),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.listings is
  'A piece of agricultural land posted by an owner for sale, rent, or lease.';
comment on column public.listings.owner_id is
  'auth.users.id of the listing owner. Enforced by RLS, not just this FK.';
comment on column public.listings.price is
  'Numeric monetary value only (e.g. 9500000), never a formatted string like "95 Lakh". Formatting is a UI concern (see src/lib/listings/format.ts).';
comment on column public.listings.status is
  'draft: incomplete/unsubmitted. pending: reserved for a future approval step, unused in V1. published: publicly visible. rejected: reserved for future moderation. archived: owner-removed/soft-deleted.';

-- ---------------------------------------------------------------------------
-- listing_images
-- ---------------------------------------------------------------------------

create table if not exists public.listing_images (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  image_url text not null check (char_length(image_url) > 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

comment on table public.listing_images is
  'One or more photo URLs per listing, ordered by sort_order. Image binaries live in Supabase Storage (bucket TBD in Phase 2B) — this table only stores references.';

-- ---------------------------------------------------------------------------
-- updated_at trigger
--
-- Generic on purpose: reuse this function for any future table that needs
-- the same behavior (profiles, saved_listings, enquiries, ...) instead of
-- writing a new trigger function per table.
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_listings_updated_at on public.listings;
create trigger set_listings_updated_at
  before update on public.listings
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Indexes
--
-- (status, created_at desc) covers the most common real query: "published
-- listings, newest first" (the homepage/search feed). The remaining single-
-- column indexes cover individual filters (deal type, land type, location,
-- price range, acreage range) and owner-scoped lookups (the future "my
-- listings" view).
-- ---------------------------------------------------------------------------

create index if not exists idx_listings_status_created_at
  on public.listings (status, created_at desc);
create index if not exists idx_listings_deal_type on public.listings (deal_type);
create index if not exists idx_listings_land_type on public.listings (land_type);
create index if not exists idx_listings_state on public.listings (state);
create index if not exists idx_listings_district on public.listings (district);
create index if not exists idx_listings_price on public.listings (price);
create index if not exists idx_listings_acreage on public.listings (acreage);
create index if not exists idx_listings_owner_id on public.listings (owner_id);

create index if not exists idx_listing_images_listing_id_sort_order
  on public.listing_images (listing_id, sort_order);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.listings enable row level security;
alter table public.listing_images enable row level security;

-- listings: public can read published listings only.
create policy "Published listings are publicly readable"
  on public.listings
  for select
  to anon, authenticated
  using (status = 'published');

-- listings: an owner can always read their own listings, at any status.
-- Combined with the policy above (both permissive SELECT policies for the
-- same command are OR'd together), an owner sees published listings plus
-- their own drafts/pending/rejected/archived ones.
create policy "Owners can read their own listings"
  on public.listings
  for select
  to authenticated
  using (owner_id = auth.uid());

-- listings: only a signed-in user can create a listing, and only for
-- themselves — never on behalf of another owner_id, and never anonymously.
create policy "Owners can create their own listings"
  on public.listings
  for insert
  to authenticated
  with check (owner_id = auth.uid());

-- listings: an owner can update only their own rows, and cannot use the
-- update to reassign the listing to a different owner.
create policy "Owners can update their own listings"
  on public.listings
  for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- listings: an owner can delete only their own rows. (Application code
-- should prefer archiving — status = 'archived' — over a hard delete; this
-- policy exists for completeness, not to encourage hard deletes.)
create policy "Owners can delete their own listings"
  on public.listings
  for delete
  to authenticated
  using (owner_id = auth.uid());

-- listing_images: public can read images of published listings only. Uses
-- an EXISTS join against listings rather than duplicating owner_id onto
-- listing_images.
create policy "Images of published listings are publicly readable"
  on public.listing_images
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_images.listing_id
        and l.status = 'published'
    )
  );

-- listing_images: an owner can read images of their own listings regardless
-- of status.
create policy "Owners can read images of their own listings"
  on public.listing_images
  for select
  to authenticated
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_images.listing_id
        and l.owner_id = auth.uid()
    )
  );

-- listing_images: an owner can attach images only to their own listings.
create policy "Owners can add images to their own listings"
  on public.listing_images
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.listings l
      where l.id = listing_images.listing_id
        and l.owner_id = auth.uid()
    )
  );

-- listing_images: an owner can reorder/edit images of their own listings.
create policy "Owners can update images of their own listings"
  on public.listing_images
  for update
  to authenticated
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_images.listing_id
        and l.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.listings l
      where l.id = listing_images.listing_id
        and l.owner_id = auth.uid()
    )
  );

-- listing_images: an owner can remove images of their own listings.
create policy "Owners can delete images of their own listings"
  on public.listing_images
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_images.listing_id
        and l.owner_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- Grants
--
-- Belt-and-suspenders alongside RLS: explicit so this migration is correct
-- regardless of a project's default-privilege configuration. RLS policies
-- above are still the actual access boundary.
-- ---------------------------------------------------------------------------

grant select on public.listings to anon;
grant select, insert, update, delete on public.listings to authenticated;

grant select on public.listing_images to anon;
grant select, insert, update, delete on public.listing_images to authenticated;
