-- Equipment & Services: database foundation.
--
-- Creates `public.equipment_service_categories`, `public.equipment_services`,
-- `public.equipment_service_images`, `public.saved_equipment_services`, and
-- the `equipment-service-images` Storage bucket. Also makes small, additive
-- changes to *existing* shared tables so this new marketplace reuses the
-- existing vendor/messaging architecture instead of duplicating it:
--   - `public.messages` gains a nullable `equipment_service_id` column
--     (mirroring the existing `listing_id`/`product_id`), plus the
--     mutual-exclusivity CHECK is widened to cover all three.
--   - `public.conversations`' INSERT policy is widened so a buyer can start
--     a conversation with someone who owns a published equipment/service
--     listing, not only a published land listing or product.
--   - `public.vendor_profiles`' public-read policy is widened the same way
--     — today it only grants public visibility to a vendor with a
--     published *product*; a seller who only lists equipment/services would
--     otherwise have an invisible vendor profile despite RLS intending
--     public vendors to be discoverable.
--
-- Deliberately reuses `public.vendor_profiles` as-is (no new columns, no new
-- profile table) — it is already generic vendor/business display data with
-- no product-specific columns, exactly the "Name/business name,
-- description, contact number, address, GSTIN" this module needs. Equipment
-- listing ownership never depends on it (same as products): that's
-- `equipment_services.owner_id = auth.uid()` alone.
--
-- Does NOT touch `public.listings`, `public.products`, `public.profiles`,
-- `public.enquiries`, `public.reports`, `public.admins`,
-- `public.suspended_users`, or any `auth.*` table. Follows this project's
-- existing conventions throughout: enum-like columns are `text` + `CHECK`,
-- ownership is enforced by RLS referencing `auth.uid()`, `set_updated_at()`
-- is reused rather than redefined, and every statement is written so this
-- file is idempotent-safe to re-run up to the same caveats already
-- documented in docs/DATABASE.md (`create table if not exists` is safe;
-- plain `create policy` is not, if it already applied once).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- equipment_service_categories
--
-- A dedicated reference table, same reasoning as product_categories: an
-- admin should be able to rename/reorder/retire a category without a
-- migration. Scoped per `listing_type` (unique on the pair) rather than one
-- flat list — "Tractors" only ever makes sense under Equipment,
-- "Ploughing / Tilling" only under Services; the conceptual tree in the
-- product brief is exactly two disjoint category sets, not one shared list
-- with a type flag bolted on.
-- ---------------------------------------------------------------------------

create table if not exists public.equipment_service_categories (
  id uuid primary key default gen_random_uuid(),
  listing_type text not null check (listing_type in ('equipment', 'service')),
  slug text not null check (char_length(slug) between 1 and 60),
  name text not null check (char_length(name) between 1 and 80),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique (listing_type, slug)
);

comment on table public.equipment_service_categories is
  'Launch-time reference list of equipment/service categories, scoped per listing_type (equipment vs service). Publicly readable, not writable by normal users — managed via migration/admin only, same style as public.product_categories.';

drop trigger if exists set_equipment_service_categories_updated_at on public.equipment_service_categories;
create trigger set_equipment_service_categories_updated_at
  before update on public.equipment_service_categories
  for each row
  execute function public.set_updated_at();

insert into public.equipment_service_categories (listing_type, slug, name, sort_order) values
  ('equipment', 'tractors', 'Tractors', 0),
  ('equipment', 'harvesters', 'Harvesters', 1),
  ('equipment', 'tillers-power-tillers', 'Tillers / Power Tillers', 2),
  ('equipment', 'cultivators', 'Cultivators', 3),
  ('equipment', 'seeders-planters', 'Seeders / Planters', 4),
  ('equipment', 'sprayers', 'Sprayers', 5),
  ('equipment', 'pumps-motors', 'Pumps & Motors', 6),
  ('equipment', 'trailers-implements', 'Trailers & Implements', 7),
  ('equipment', 'other-equipment', 'Other Equipment', 8),
  ('service', 'tractor-machinery-rental', 'Tractor / Machinery Rental', 0),
  ('service', 'custom-hiring', 'Custom Hiring', 1),
  ('service', 'ploughing-tilling', 'Ploughing / Tilling', 2),
  ('service', 'sowing-planting', 'Sowing / Planting', 3),
  ('service', 'harvesting', 'Harvesting', 4),
  ('service', 'spraying', 'Spraying', 5),
  ('service', 'transport-farm-logistics', 'Transport / Farm Logistics', 6),
  ('service', 'irrigation-services', 'Irrigation Services', 7),
  ('service', 'labour-farm-services', 'Labour / Farm Services', 8),
  ('service', 'other-services', 'Other Services', 9)
on conflict (listing_type, slug) do nothing;

create index if not exists idx_equipment_service_categories_type_active_sort
  on public.equipment_service_categories (listing_type, is_active, sort_order);

-- ---------------------------------------------------------------------------
-- equipment_services
--
-- Mirrors public.products' conventions closely, adapted for a materially
-- different pricing model: a product always has one numeric price; an
-- equipment/service listing's price can be a one-time amount, a per-unit
-- rate (hour/day/acre/trip/unit), negotiable, or "contact for quote" with no
-- amount at all. `pricing_type` + nullable `price_amount` models this
-- without assuming every row has a fixed price — the CHECK below only
-- requires an amount when the pricing type is actually numeric.
--
-- `location_note` is a single free-text field (like vendor_profiles.
-- store_address) — coverage/location matters for a service ("Serves
-- Mandya & Mysuru taluks") and can matter for equipment, but the brief is
-- explicit that this should stay simple: no state/district/village/map/
-- lat-long. A specific listing's coverage can differ from the vendor's
-- general store address, so it lives on the listing, not only on
-- vendor_profiles.
--
-- `status` reuses the exact same vocabulary as listings.status/
-- products.status so a future generic moderation tool can treat all three
-- uniformly. `featured_until` is the only monetization-readiness field here
-- (same "featured iff featured_until > now(), single source of truth, no
-- separate boolean" reasoning as products.featured_until) — inert until a
-- future promoted-listing feature sets it; no UI or purchasing exists yet.
-- Booking/quote-request/commission features described in the brief are
-- deliberately NOT modeled here (no columns added speculatively) — the
-- brief only asks that this schema not make them *difficult* later, and a
-- separate `equipment_service_bookings`/`equipment_service_quotes` table
-- referencing this one by id is the natural, non-breaking way to add them
-- when actually built.
-- ---------------------------------------------------------------------------

create table if not exists public.equipment_services (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  category_id uuid not null references public.equipment_service_categories (id) on delete restrict,

  listing_type text not null check (listing_type in ('equipment', 'service')),
  title text not null check (char_length(title) between 3 and 200),
  description text not null check (char_length(description) between 20 and 4000),

  -- Equipment-only optional metadata — never required, never shown for a
  -- service listing (see the application layer). Kept as plain nullable
  -- columns rather than a separate table: cheap, and every one of these
  -- genuinely only makes sense on physical equipment.
  brand text check (brand is null or char_length(brand) between 1 and 120),
  model text check (model is null or char_length(model) between 1 and 120),
  year integer check (year is null or year between 1950 and 2100),
  condition text check (condition is null or condition in ('new', 'used', 'refurbished')),

  pricing_type text not null
    check (pricing_type in (
      'fixed', 'per_hour', 'per_day', 'per_acre', 'per_trip', 'per_unit',
      'negotiable', 'contact_for_price'
    )),
  price_amount numeric(12, 2) check (price_amount is null or price_amount >= 0),
  unit_label text check (unit_label is null or char_length(unit_label) <= 40),
  -- A numeric pricing type must carry an amount; "negotiable"/
  -- "contact_for_price" are the only two allowed to have none.
  check (pricing_type in ('negotiable', 'contact_for_price') or price_amount is not null),

  location_note text check (location_note is null or char_length(location_note) <= 200),

  status text not null default 'published'
    check (status in ('draft', 'pending', 'published', 'rejected', 'archived')),
  featured_until timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.equipment_services is
  'Agricultural equipment for sale/hire and farm services — the Equipment & Services marketplace. Ownership is owner_id = auth.uid() alone, enforced by RLS; vendor/business display data lives in the existing public.vendor_profiles, not on this table.';
comment on column public.equipment_services.pricing_type is
  'How price_amount (if any) should be read: fixed = one-time amount; per_hour/per_day/per_acre/per_trip/per_unit = a rate; negotiable/contact_for_price = no fixed amount at all (price_amount is null for these two).';
comment on column public.equipment_services.featured_until is
  'Monetization-readiness only (inert for now) — mirrors public.products.featured_until exactly: "featured" iff featured_until > now(), no separate boolean, no UI or purchasing exists yet.';

drop trigger if exists set_equipment_services_updated_at on public.equipment_services;
create trigger set_equipment_services_updated_at
  before update on public.equipment_services
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- equipment_service_images — direct clone of product_images' shape.
-- ---------------------------------------------------------------------------

create table if not exists public.equipment_service_images (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.equipment_services (id) on delete cascade,
  image_url text not null check (char_length(image_url) > 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

comment on table public.equipment_service_images is
  'One or more photo URLs per equipment/service listing, ordered by sort_order — same shape as public.product_images. Image binaries live in the equipment-service-images Storage bucket; this table only stores references.';

-- ---------------------------------------------------------------------------
-- saved_equipment_services — direct clone of saved_products' shape.
-- ---------------------------------------------------------------------------

create table if not exists public.saved_equipment_services (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  listing_id uuid not null references public.equipment_services (id) on delete cascade,
  created_at timestamptz not null default now(),

  unique (user_id, listing_id)
);

comment on table public.saved_equipment_services is
  'A user bookmarking an equipment/service listing for later — same shape as public.saved_products. One row per (user, listing).';

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index if not exists idx_equipment_services_status_created_at
  on public.equipment_services (status, created_at desc);
create index if not exists idx_equipment_services_listing_type
  on public.equipment_services (listing_type);
create index if not exists idx_equipment_services_category_id
  on public.equipment_services (category_id);
create index if not exists idx_equipment_services_owner_id
  on public.equipment_services (owner_id);
create index if not exists idx_equipment_services_featured_until
  on public.equipment_services (featured_until) where featured_until is not null;

create index if not exists idx_equipment_service_images_listing_id_sort_order
  on public.equipment_service_images (listing_id, sort_order);

create index if not exists idx_saved_equipment_services_user_id_created_at
  on public.saved_equipment_services (user_id, created_at desc);
create index if not exists idx_saved_equipment_services_listing_id
  on public.saved_equipment_services (listing_id);

-- ---------------------------------------------------------------------------
-- Row Level Security — equipment_service_categories
-- ---------------------------------------------------------------------------

alter table public.equipment_service_categories enable row level security;

create policy "Equipment/service categories are publicly readable"
  on public.equipment_service_categories
  for select
  to anon, authenticated
  using (true);

grant select on public.equipment_service_categories to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security — equipment_services
--
-- Directly mirrors public.products' policy set: public read of published
-- rows, owner-scoped read/write of their own rows at any status. No
-- column-scoped grant for featured_until — same as products (see that
-- migration's own comment): every other column here is legitimately
-- owner-editable, and featured_until is protected at the application layer
-- (never part of the fields the edit form/action can set), not by a DB
-- grant, for consistency with how products already works.
-- ---------------------------------------------------------------------------

alter table public.equipment_services enable row level security;

create policy "Published equipment/services are publicly readable"
  on public.equipment_services
  for select
  to anon, authenticated
  using (status = 'published');

create policy "Owners can read their own equipment/services"
  on public.equipment_services
  for select
  to authenticated
  using (owner_id = auth.uid());

create policy "Owners can create their own equipment/services"
  on public.equipment_services
  for insert
  to authenticated
  with check (owner_id = auth.uid());

create policy "Owners can update their own equipment/services"
  on public.equipment_services
  for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "Owners can delete their own equipment/services"
  on public.equipment_services
  for delete
  to authenticated
  using (owner_id = auth.uid());

grant select on public.equipment_services to anon;
grant select, insert, update, delete on public.equipment_services to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security — equipment_service_images
--
-- Directly mirrors public.product_images: ownership derived via an EXISTS
-- join against the parent equipment_services row.
-- ---------------------------------------------------------------------------

alter table public.equipment_service_images enable row level security;

create policy "Images of published equipment/services are publicly readable"
  on public.equipment_service_images
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.equipment_services e
      where e.id = equipment_service_images.listing_id
        and e.status = 'published'
    )
  );

create policy "Owners can read images of their own equipment/services"
  on public.equipment_service_images
  for select
  to authenticated
  using (
    exists (
      select 1 from public.equipment_services e
      where e.id = equipment_service_images.listing_id
        and e.owner_id = auth.uid()
    )
  );

create policy "Owners can add images to their own equipment/services"
  on public.equipment_service_images
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.equipment_services e
      where e.id = equipment_service_images.listing_id
        and e.owner_id = auth.uid()
    )
  );

create policy "Owners can update images of their own equipment/services"
  on public.equipment_service_images
  for update
  to authenticated
  using (
    exists (
      select 1 from public.equipment_services e
      where e.id = equipment_service_images.listing_id
        and e.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.equipment_services e
      where e.id = equipment_service_images.listing_id
        and e.owner_id = auth.uid()
    )
  );

create policy "Owners can delete images of their own equipment/services"
  on public.equipment_service_images
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.equipment_services e
      where e.id = equipment_service_images.listing_id
        and e.owner_id = auth.uid()
    )
  );

grant select on public.equipment_service_images to anon;
grant select, insert, update, delete on public.equipment_service_images to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security — saved_equipment_services
--
-- Directly mirrors public.saved_products. No anonymous access; no UPDATE
-- policy (unsave-then-resave is the correct operation, not an edit).
-- ---------------------------------------------------------------------------

alter table public.saved_equipment_services enable row level security;

create policy "Users can read their own saved equipment/services"
  on public.saved_equipment_services
  for select
  to authenticated
  using (user_id = auth.uid());

create policy "Users can save equipment/services for themselves"
  on public.saved_equipment_services
  for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "Users can remove their own saved equipment/services"
  on public.saved_equipment_services
  for delete
  to authenticated
  using (user_id = auth.uid());

grant select, insert, delete on public.saved_equipment_services to authenticated;

-- ---------------------------------------------------------------------------
-- public.messages.equipment_service_id
--
-- The equipment/service-marketplace analogue of the existing
-- messages.listing_id/messages.product_id. A future
-- getOrCreateConversationForEquipmentService()/sendMessage() extension
-- (application code) would set this the same way sendMessage() already
-- sets listingId/productId today.
--
-- No RLS policy on public.messages needs to change for this column, same
-- reasoning as when product_id was added: none of the existing
-- SELECT/INSERT/UPDATE/DELETE policies reference listing_id/product_id in
-- their USING/WITH CHECK, so none need to reference equipment_service_id
-- either. The FK constraint and the widened mutual-exclusivity CHECK below
-- are the only new guarantees.
-- ---------------------------------------------------------------------------

alter table public.messages
  add column if not exists equipment_service_id uuid references public.equipment_services (id) on delete set null;

comment on column public.messages.equipment_service_id is
  'Which equipment/service listing (if any) this specific message is about — the equipment/services-marketplace analogue of messages.listing_id/messages.product_id. Nullable; see messages_single_context below for the mutual-exclusivity rule.';

alter table public.messages
  drop constraint if exists messages_single_context,
  add constraint messages_single_context
    check (
      (case when listing_id is not null then 1 else 0 end)
      + (case when product_id is not null then 1 else 0 end)
      + (case when equipment_service_id is not null then 1 else 0 end)
      <= 1
    );

comment on constraint messages_single_context on public.messages is
  'A message may reference at most one of listing_id/product_id/equipment_service_id, never more than one. All three may be null (no commerce context).';

create index if not exists idx_messages_equipment_service_id on public.messages (equipment_service_id);

-- ---------------------------------------------------------------------------
-- public.conversations — widen the INSERT policy to also allow starting a
-- conversation with a published EQUIPMENT/SERVICE listing's owner, not
-- only a published land listing's owner or a published product's vendor.
--
-- Same non-breaking OR-widening as when products was added: same policy
-- name, kept unchanged, every existing conversation continues to work
-- exactly as before — this only adds a third way the check can pass.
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
      or exists (
        select 1 from public.equipment_services e
        where e.owner_id = conversations.owner_id
          and e.status = 'published'
      )
    )
  );

-- ---------------------------------------------------------------------------
-- public.vendor_profiles — widen the public-read policy the same way.
--
-- Today it only grants public visibility to a vendor with a published
-- *product* — a seller who only ever lists equipment/services would
-- otherwise have an invisible vendor_profiles row despite RLS intending
-- public vendors to be discoverable. Same non-breaking OR-widening, same
-- policy name kept unchanged.
-- ---------------------------------------------------------------------------

drop policy if exists "Public can read vendor profiles with a published product" on public.vendor_profiles;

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
    or exists (
      select 1 from public.equipment_services e
      where e.owner_id = vendor_profiles.id
        and e.status = 'published'
    )
  );

-- ---------------------------------------------------------------------------
-- Storage: equipment-service-images bucket
--
-- Direct clone of the product-images bucket: public read, strictly
-- owner-scoped write via the first path segment matching auth.uid() — never
-- trusting a client-supplied owner id. Path convention:
-- {ownerId}/{listingId}/{index}-{random}.{extension}.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'equipment-service-images',
  'equipment-service-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "Public can read equipment/service images"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'equipment-service-images');

create policy "Owners can upload their own equipment/service images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'equipment-service-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Owners can update their own equipment/service images"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'equipment-service-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'equipment-service-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Owners can delete their own equipment/service images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'equipment-service-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
