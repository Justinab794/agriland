-- Agri Products & Prices: database foundation (Step 2 of the approved
-- architecture audit).
--
-- Creates `public.product_categories`, `public.products`, `public.product_images`,
-- `public.vendor_profiles`, `public.saved_products`, and the `product-images`
-- Storage bucket. Also makes two small, additive changes to *existing*
-- tables so the new feature can reuse the existing messaging system:
--   - `public.messages` gains a nullable `product_id` column (mirroring the
--     existing `listing_id`), plus a CHECK that a message never references
--     both a listing and a product at once.
--   - `public.conversations`' INSERT policy is widened so a buyer can start
--     a conversation with someone who owns a published PRODUCT, not only a
--     published listing — see that section's own comment for why this is
--     required and why it's safe.
--
-- Does NOT touch `public.listings`, `public.listing_images`, the
-- `listing-images` bucket, `public.saved_listings`, `public.profiles`,
-- `public.enquiries` (left exactly as-is per the Step 2 decision — product
-- V1 uses the existing conversations/messages system for vendor contact,
-- not enquiries), `public.reports`, `public.admins`, `public.suspended_users`,
-- or any `auth.*` table. No new admin/service-role bypass policy is added
-- anywhere — future product moderation goes through the existing
-- `isCurrentUserAdmin()` + service-role client pattern
-- (`src/lib/supabase/admin-client.ts`), same as listings/reports today.
--
-- Follows this project's existing conventions throughout: enum-like columns
-- are `text` + `CHECK` (never a Postgres `ENUM` type), ownership is enforced
-- by RLS referencing `auth.uid()` (never trusted from client input),
-- `public.set_updated_at()` (defined in the very first migration) is reused
-- rather than redefined, and every `CREATE POLICY`/bucket insert is written
-- so this file is idempotent-safe to re-run up to the same caveats already
-- documented in docs/DATABASE.md (`create table if not exists` /
-- `create index if not exists` are safe to re-run; plain `create policy`
-- is not, if it already applied once against a project).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- product_categories
--
-- A small, dedicated reference table rather than a CHECK-constrained text
-- column (unlike listings.deal_type/land_type) — categories plausibly need
-- their own metadata later (icon, description, a per-category commission
-- rate for monetization) and an admin should be able to rename/reorder/
-- retire one without a migration. `is_active` supports retiring a category
-- without deleting rows that still reference it (products.category_id is
-- `on delete restrict` below, so a category can never be hard-deleted out
-- from under existing products anyway — `is_active = false` is the correct
-- way to retire one).
-- ---------------------------------------------------------------------------

create table if not exists public.product_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (char_length(slug) between 1 and 60),
  name text not null check (char_length(name) between 1 and 80),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.product_categories is
  'Launch-time reference list of agricultural product categories (Seeds, Fertilizers, ...). Publicly readable, not writable by normal users — managed via migration/admin only, same as public.admins/public.suspended_users''s "no client mutation surface" style, except this table IS publicly readable.';
comment on column public.product_categories.is_active is
  'Retire a category from new selection without deleting it (products.category_id is `on delete restrict`, so existing rows always keep a valid reference).';

drop trigger if exists set_product_categories_updated_at on public.product_categories;
create trigger set_product_categories_updated_at
  before update on public.product_categories
  for each row
  execute function public.set_updated_at();

-- Launch categories (Step 2, decision 3). `on conflict (slug) do nothing`
-- makes this section safe to re-run without duplicating rows.
insert into public.product_categories (slug, name, sort_order) values
  ('seeds', 'Seeds', 0),
  ('fertilizers', 'Fertilizers', 1),
  ('pesticides-crop-protection', 'Pesticides / Crop Protection', 2),
  ('irrigation', 'Irrigation', 3),
  ('farm-tools', 'Farm Tools', 4),
  ('animal-farm-supplies', 'Animal / Farm Supplies', 5),
  ('organic-inputs', 'Organic Inputs', 6),
  ('feed-fodder', 'Feed & Fodder', 7),
  ('other', 'Other', 8)
on conflict (slug) do nothing;

create index if not exists idx_product_categories_active_sort_order
  on public.product_categories (is_active, sort_order);

-- ---------------------------------------------------------------------------
-- products
--
-- Mirrors public.listings' shape/conventions closely (see
-- 20260820120000_create_listings_and_listing_images.sql): free-text
-- state/district/village/locality (validated against the canonical
-- src/lib/geography/india.ts at the application layer, same as listings),
-- numeric price + a text+CHECK price_unit, a status lifecycle reusing the
-- exact same vocabulary as listings.status so a future generic moderation
-- tool can treat both uniformly, and vendor_id -> auth.users(id) as the one
-- and only ownership mechanism (no separate vendor account/auth system —
-- Step 2 decision 5).
--
-- `availability` is deliberately separate from `status`: `status` is about
-- moderation/publication lifecycle (draft/pending/published/rejected/
-- archived), `availability` is about whether the product can currently be
-- bought (in_stock/out_of_stock/made_to_order/seasonal) — a vendor can mark
-- something out of stock without unpublishing it and losing its
-- discoverability.
--
-- `featured_until` is the only monetization-readiness field on this table
-- (Step 2 decision 12): a product is "featured" iff `featured_until is not
-- null and featured_until > now()` — a single source of truth, no separate
-- boolean that could drift out of sync, no cron needed to flip anything off.
-- Inert until something (an admin action now, self-serve paid promotion
-- later) actually sets it; no featured-products UI or purchasing exists yet.
-- ---------------------------------------------------------------------------

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),

  vendor_id uuid not null references auth.users (id) on delete cascade,
  category_id uuid not null references public.product_categories (id) on delete restrict,

  title text not null check (char_length(title) between 1 and 200),
  description text not null default '',
  brand text check (brand is null or char_length(brand) between 1 and 120),
  -- Tri-state: true = yes, false = no, null = not specified. Never assume
  -- false from null — same convention as listings.electricity_available/
  -- listings.road_access.
  is_organic boolean,

  price numeric(12, 2) not null check (price >= 0),
  price_unit text not null default 'per_unit'
    check (price_unit in ('per_unit', 'per_kg', 'per_quintal', 'per_litre', 'total')),
  -- Free-text escape hatch for packaging a closed enum can't capture (e.g.
  -- "50kg bag", "5L can") — same reasoning as listings.crop_type staying
  -- free text instead of a closed enum.
  unit_label text check (unit_label is null or char_length(unit_label) <= 40),
  quantity_available numeric(12, 2) check (quantity_available is null or quantity_available >= 0),

  -- One location per product for V1 (Step 2 decision 4) — same shape as
  -- listings, no multi-warehouse/multi-location modeling yet.
  state text not null check (char_length(state) > 0),
  district text not null check (char_length(district) > 0),
  village text,
  locality text,
  latitude numeric(9, 6) check (latitude between -90 and 90),
  longitude numeric(9, 6) check (longitude between -180 and 180),

  status text not null default 'draft'
    check (status in ('draft', 'pending', 'published', 'rejected', 'archived')),
  availability text not null default 'in_stock'
    check (availability in ('in_stock', 'out_of_stock', 'made_to_order', 'seasonal')),

  -- Monetization-readiness only (Step 2 decision 12) — inert until a
  -- featured-products feature actually sets/reads this. No payments,
  -- purchasing, or admin UI for it exists yet.
  featured_until timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.products is
  'An agricultural product/input (seeds, fertilizer, tools, etc.) listed for sale by a vendor. Ownership is vendor_id -> auth.users(id) directly — there is no separate vendor account/auth system (see public.vendor_profiles for optional supplementary business display data).';
comment on column public.products.vendor_id is
  'auth.users.id of the vendor. Enforced by RLS, not just this FK — same pattern as listings.owner_id.';
comment on column public.products.price is
  'Numeric monetary value only, never a formatted string — same convention as listings.price.';
comment on column public.products.availability is
  'Independent of status: a product can be out_of_stock/made_to_order/seasonal while still published (and therefore still discoverable) — this is NOT a moderation state.';
comment on column public.products.featured_until is
  'Monetization-readiness field, inert for now: a product counts as "featured" iff featured_until is not null and featured_until > now(). No featured-products purchasing or admin UI exists yet — see docs/DATABASE.md.';
comment on column public.products.status is
  'draft: incomplete/unsubmitted. pending: reserved for a future approval step, unused in V1 (same as listings.status). published: publicly visible. rejected: reserved for future moderation. archived: vendor-removed/soft-deleted.';

drop trigger if exists set_products_updated_at on public.products;
create trigger set_products_updated_at
  before update on public.products
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- product_images — direct clone of listing_images' shape.
-- ---------------------------------------------------------------------------

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  image_url text not null check (char_length(image_url) > 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

comment on table public.product_images is
  'One or more photo URLs per product, ordered by sort_order — same shape as public.listing_images. Image binaries live in the product-images Storage bucket; this table only stores references.';

-- ---------------------------------------------------------------------------
-- vendor_profiles
--
-- A 1:1 extension of auth.users for optional, supplementary business/vendor
-- display data — a sibling to public.profiles, not a merge into it.
-- public.profiles stays generic and shared by every user (land buyers
-- included); "vendor" is an optional role a subset of users take on, with
-- business-specific fields that would otherwise sit null on every
-- non-vendor row. Created lazily by the app on first save, same as
-- public.profiles. Ownership of a *product* never depends on this table —
-- that's products.vendor_id = auth.uid() alone; this is purely supplementary
-- display/business metadata.
--
-- is_verified/subscription_tier/subscription_expires_at are the
-- monetization-readiness fields from the audit (Step 2 decision 12) — see
-- the column-scoped grants at the end of this table's RLS section for why
-- they are deliberately NOT writable by the vendor themselves, even though
-- nothing reads or enforces them yet.
-- ---------------------------------------------------------------------------

create table if not exists public.vendor_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  business_name text check (business_name is null or char_length(business_name) between 1 and 160),
  business_description text check (business_description is null or char_length(business_description) <= 2000),
  whatsapp_number text check (whatsapp_number is null or char_length(whatsapp_number) <= 20),
  logo_url text,

  is_verified boolean not null default false,
  subscription_tier text not null default 'free'
    check (subscription_tier in ('free', 'basic', 'pro')),
  subscription_expires_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.vendor_profiles is
  'Optional business/vendor display data extending auth.users 1:1 — a sibling to public.profiles, never a replacement for it. Product ownership never depends on this table (see public.products.vendor_id).';
comment on column public.vendor_profiles.is_verified is
  'Monetization/trust readiness field, inert for now — no verification workflow or admin UI exists yet. Deliberately NOT vendor-writable (see the column-scoped grants below): a vendor must never be able to self-grant verified status.';
comment on column public.vendor_profiles.subscription_tier is
  'Monetization-readiness field, inert for now — no subscription/payment feature exists yet. Deliberately NOT vendor-writable (see the column-scoped grants below): a vendor must never be able to self-grant a paid tier.';
comment on column public.vendor_profiles.subscription_expires_at is
  'Monetization-readiness field, inert for now — paired with subscription_tier. Deliberately NOT vendor-writable, same reasoning.';

drop trigger if exists set_vendor_profiles_updated_at on public.vendor_profiles;
create trigger set_vendor_profiles_updated_at
  before update on public.vendor_profiles
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- saved_products — direct clone of saved_listings' shape.
-- ---------------------------------------------------------------------------

create table if not exists public.saved_products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),

  unique (user_id, product_id)
);

comment on table public.saved_products is
  'A user bookmarking a product for later — same shape as public.saved_listings. One row per (user, product).';

-- ---------------------------------------------------------------------------
-- Indexes
--
-- Mirrors the listings index strategy: (status, created_at desc) for the
-- main published-newest feed, individual filter columns, and an
-- owner/vendor-scoped lookup index.
-- ---------------------------------------------------------------------------

create index if not exists idx_products_status_created_at
  on public.products (status, created_at desc);
create index if not exists idx_products_category_id on public.products (category_id);
create index if not exists idx_products_state on public.products (state);
create index if not exists idx_products_district on public.products (district);
create index if not exists idx_products_price on public.products (price);
create index if not exists idx_products_availability on public.products (availability);
create index if not exists idx_products_vendor_id on public.products (vendor_id);
-- Partial index for "currently featured" queries — small and cheap since
-- most rows will have a null featured_until.
create index if not exists idx_products_featured_until
  on public.products (featured_until) where featured_until is not null;

create index if not exists idx_product_images_product_id_sort_order
  on public.product_images (product_id, sort_order);

create index if not exists idx_saved_products_user_id_created_at
  on public.saved_products (user_id, created_at desc);
create index if not exists idx_saved_products_product_id
  on public.saved_products (product_id);

-- ---------------------------------------------------------------------------
-- Row Level Security — product_categories
-- ---------------------------------------------------------------------------

alter table public.product_categories enable row level security;

create policy "Product categories are publicly readable"
  on public.product_categories
  for select
  to anon, authenticated
  using (true);

-- No INSERT/UPDATE/DELETE policy and no such grant to anon/authenticated at
-- all — categories are migration/admin-managed only (see the table comment
-- above). A future admin category-management tool would use the
-- service-role client, same pattern as public.admins/public.suspended_users.

grant select on public.product_categories to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security — products
--
-- Directly mirrors public.listings' policy set (see
-- 20260820120000_create_listings_and_listing_images.sql): public read of
-- published rows, vendor-scoped read/write of their own rows at any status.
-- vendor_id reassignment is prevented purely by the UPDATE policy's
-- using()+with check() symmetry (a client can only ever "update" vendor_id
-- to their own auth.uid(), never to someone else's) — the same mechanism
-- that already protects listings.owner_id, no column-scoped grant needed
-- here since (unlike vendor_profiles below) every other column on this
-- table is legitimately vendor-editable.
-- ---------------------------------------------------------------------------

alter table public.products enable row level security;

create policy "Published products are publicly readable"
  on public.products
  for select
  to anon, authenticated
  using (status = 'published');

create policy "Vendors can read their own products"
  on public.products
  for select
  to authenticated
  using (vendor_id = auth.uid());

create policy "Vendors can create their own products"
  on public.products
  for insert
  to authenticated
  with check (vendor_id = auth.uid());

create policy "Vendors can update their own products"
  on public.products
  for update
  to authenticated
  using (vendor_id = auth.uid())
  with check (vendor_id = auth.uid());

create policy "Vendors can delete their own products"
  on public.products
  for delete
  to authenticated
  using (vendor_id = auth.uid());

grant select on public.products to anon;
grant select, insert, update, delete on public.products to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security — product_images
--
-- Directly mirrors public.listing_images: ownership derived via an EXISTS
-- join against the parent products row rather than duplicating vendor_id
-- onto this table.
-- ---------------------------------------------------------------------------

alter table public.product_images enable row level security;

create policy "Images of published products are publicly readable"
  on public.product_images
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.products p
      where p.id = product_images.product_id
        and p.status = 'published'
    )
  );

create policy "Vendors can read images of their own products"
  on public.product_images
  for select
  to authenticated
  using (
    exists (
      select 1 from public.products p
      where p.id = product_images.product_id
        and p.vendor_id = auth.uid()
    )
  );

create policy "Vendors can add images to their own products"
  on public.product_images
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.products p
      where p.id = product_images.product_id
        and p.vendor_id = auth.uid()
    )
  );

create policy "Vendors can update images of their own products"
  on public.product_images
  for update
  to authenticated
  using (
    exists (
      select 1 from public.products p
      where p.id = product_images.product_id
        and p.vendor_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.products p
      where p.id = product_images.product_id
        and p.vendor_id = auth.uid()
    )
  );

create policy "Vendors can delete images of their own products"
  on public.product_images
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.products p
      where p.id = product_images.product_id
        and p.vendor_id = auth.uid()
    )
  );

grant select on public.product_images to anon;
grant select, insert, update, delete on public.product_images to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security — vendor_profiles
--
-- Directly mirrors public.profiles: self-read always, public read only for
-- a vendor with at least one published product (zero public exposure for a
-- user who has never listed a product), self-insert/update.
--
-- Column-scoped grants (not a blanket grant, unlike public.profiles) are the
-- real guarantee that is_verified/subscription_tier/subscription_expires_at
-- can never be set by a vendor via INSERT or UPDATE — same "column-scoped
-- GRANT is the hard guarantee, independent of the policy's row-scoping"
-- pattern already used for enquiries.status and conversations.last_message_at.
-- Only a future service-role/admin path can ever set those three columns.
-- ---------------------------------------------------------------------------

alter table public.vendor_profiles enable row level security;

create policy "Vendors can read their own vendor profile"
  on public.vendor_profiles
  for select
  to authenticated
  using (id = auth.uid());

create policy "Public can read vendor profiles with a published product"
  on public.vendor_profiles
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.products p
      where p.vendor_id = vendor_profiles.id
        and p.status = 'published'
    )
  );

create policy "Vendors can create their own vendor profile"
  on public.vendor_profiles
  for insert
  to authenticated
  with check (id = auth.uid());

create policy "Vendors can update their own vendor profile"
  on public.vendor_profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

grant select on public.vendor_profiles to anon;
grant select on public.vendor_profiles to authenticated;
grant insert (id, business_name, business_description, whatsapp_number, logo_url)
  on public.vendor_profiles to authenticated;
grant update (business_name, business_description, whatsapp_number, logo_url)
  on public.vendor_profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security — saved_products
--
-- Directly mirrors public.saved_listings. No anonymous access at all; no
-- UPDATE policy (unsave-then-resave is the correct operation, not an edit).
-- ---------------------------------------------------------------------------

alter table public.saved_products enable row level security;

create policy "Users can read their own saved products"
  on public.saved_products
  for select
  to authenticated
  using (user_id = auth.uid());

create policy "Users can save products for themselves"
  on public.saved_products
  for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "Users can remove their own saved products"
  on public.saved_products
  for delete
  to authenticated
  using (user_id = auth.uid());

grant select, insert, delete on public.saved_products to authenticated;

-- ---------------------------------------------------------------------------
-- public.messages.product_id
--
-- The product-marketplace analogue of the existing messages.listing_id
-- (see 20260828000000_unify_conversations_by_participant_pair.sql) — a
-- message may optionally reference the product it's about. A future
-- getOrCreateConversationForProduct()/sendMessage() extension (application
-- code, not built in this DATABASE-ONLY step) would set this the same way
-- sendMessage() already sets listingId today.
--
-- No RLS policy on public.messages needs to change for this column: none
-- of the existing SELECT/INSERT/UPDATE/DELETE policies on messages
-- reference listing_id in their USING/WITH CHECK, so none of them need to
-- reference product_id either — confirmed by re-reading
-- 20260821220000_create_conversations_and_messages.sql,
-- 20260825000000_allow_own_message_deletion.sql, and
-- 20260828000000_unify_conversations_by_participant_pair.sql before writing
-- this migration. The FK constraint (this column must name a real product)
-- and the mutual-exclusivity CHECK below are the only new guarantees;
-- application-level relevance validation (mirroring
-- isListingOwnedByParticipant) is a future sendMessage() concern, not a
-- security boundary, same as listingId today.
-- ---------------------------------------------------------------------------

alter table public.messages
  add column if not exists product_id uuid references public.products (id) on delete set null;

comment on column public.messages.product_id is
  'Which product (if any) this specific message is about — the product-marketplace analogue of messages.listing_id. Nullable; see messages_single_context below for the mutual-exclusivity rule with listing_id.';

alter table public.messages
  drop constraint if exists messages_single_context,
  add constraint messages_single_context
    check (listing_id is null or product_id is null);

comment on constraint messages_single_context on public.messages is
  'A message may reference at most one of listing_id/product_id, never both. Either or both may be null (no commerce context).';

create index if not exists idx_messages_product_id on public.messages (product_id);

-- ---------------------------------------------------------------------------
-- public.conversations — widen the INSERT policy to also allow starting a
-- conversation with a published PRODUCT's vendor, not only a published
-- listing's owner.
--
-- Required, not optional: without this, a buyer could never legally start
-- a conversation with a pure product vendor who owns zero land listings —
-- the existing policy only ever checked public.listings. This is a
-- non-breaking OR-widening of the exact same policy (same name, kept
-- unchanged, matching how the "unify conversations by participant pair"
-- migration itself already rewrote this policy's body once under the same
-- name) — every existing land-listing conversation continues to work
-- exactly as before; this only adds a second way the check can pass.
--
-- Every other policy on conversations/messages (SELECT/UPDATE on
-- conversations; SELECT/INSERT/UPDATE/DELETE on messages) is unchanged and
-- untouched by this migration — none of them were ever scoped by
-- listing_id in the first place, so none needed widening for products
-- either (see the messages.product_id section above).
-- ---------------------------------------------------------------------------

drop policy if exists "Buyers can start a conversation with the real listing owner" on public.conversations;

create policy "Buyers can start a conversation with the real listing owner"
  on public.conversations
  for insert
  to authenticated
  with check (
    buyer_id = auth.uid()
    and owner_id <> auth.uid()
    and (
      exists (
        select 1 from public.listings l
        where l.owner_id = conversations.owner_id
          and l.status = 'published'
      )
      or exists (
        select 1 from public.products p
        where p.vendor_id = conversations.owner_id
          and p.status = 'published'
      )
    )
  );

-- ---------------------------------------------------------------------------
-- Storage: product-images bucket
--
-- Direct clone of the listing-images bucket (see
-- 20260821000000_create_listing_images_storage_bucket.sql): public read,
-- strictly owner(vendor)-scoped write via the first path segment matching
-- auth.uid() — never trusting a client-supplied vendor id. Path convention:
-- {vendorId}/{productId}/{index}-{random}.{extension}.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "Public can read product images"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'product-images');

create policy "Vendors can upload their own product images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'product-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Vendors can update their own product images"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'product-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'product-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Vendors can delete their own product images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'product-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
