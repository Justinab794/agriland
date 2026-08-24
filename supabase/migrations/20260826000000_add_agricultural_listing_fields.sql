-- Phase 4A: agricultural listing attributes.
--
-- Adds 8 new, entirely optional columns to the existing public.listings
-- table (see 20260820120000_create_listings_and_listing_images.sql) so an
-- owner can describe crop, water, electricity, road access, terrain, and
-- existing structures — none of it required. Every column is nullable and
-- defaults to NULL: no existing row is touched, no backfill runs, and
-- nothing here changes an existing column, index, RLS policy, or grant.
-- The already-published "Owners can update their own listings" / "Owners
-- can read their own listings" policies already cover new columns on this
-- table column-agnostically — no new policy is needed or added.
--
-- document_status is explicitly informational only — seller-declared,
-- never verified. This migration does not add a "verified" flag, trust
-- badge, or any verification mechanism, and none should ever be inferred
-- from this column's presence.
--
-- Enum-like columns use text + CHECK, matching this table's existing
-- deal_type/land_type/price_unit/status convention, not a Postgres ENUM
-- type — adding a new allowed value later is a plain constraint change.

alter table public.listings
  add column if not exists crop_type text,
  add column if not exists water_source text
    check (water_source in ('none', 'borewell', 'open_well', 'canal_river', 'rain_fed', 'other')),
  add column if not exists electricity_available boolean,
  add column if not exists road_access boolean,
  add column if not exists terrain text
    check (terrain in ('flat', 'sloped', 'undulating', 'hilly', 'other')),
  add column if not exists has_structures boolean,
  add column if not exists structures_note text
    check (char_length(structures_note) <= 200),
  add column if not exists document_status text
    check (document_status in ('patta_rtc', 'sale_deed', 'other', 'not_specified'));

comment on column public.listings.crop_type is
  'Free-text current cultivation/crop, e.g. "Coffee", "Paddy", "Fallow". Not a closed enum — real crop variety is too broad to enumerate; a curated select + "Other" belongs in the UI, not this column. NULL means not specified.';
comment on column public.listings.water_source is
  'NULL means not specified — never assume "none" from a NULL value.';
comment on column public.listings.electricity_available is
  'Tri-state: true = yes, false = no, NULL = not specified. Must never default to false — existing rows stay NULL, not backfilled to false.';
comment on column public.listings.road_access is
  'Tri-state: true = yes, false = no, NULL = not specified. Must never default to false — existing rows stay NULL, not backfilled to false.';
comment on column public.listings.terrain is
  'NULL means not specified.';
comment on column public.listings.has_structures is
  'Whether the owner has indicated existing structures (farmhouse, shed, etc.) on the land. NULL means not specified, not "no".';
comment on column public.listings.structures_note is
  'Optional short free-text description of existing structures, up to 200 characters. Not enforced as a pair with has_structures — an owner may leave a note without checking the box, or vice versa.';
comment on column public.listings.document_status is
  'Seller-declared only. AgriLand does not verify ownership/title documents — this column must never be presented as a verification result, and no "verified" flag exists or should be added alongside it.';

-- ---------------------------------------------------------------------------
-- Indexes
--
-- Only crop_type and water_source are indexed: these are the two new
-- fields planned as real search filters (replacing the currently-inert
-- water/road/electricity checkboxes already shown on /listings — see the
-- approved V1 agricultural data model). terrain/has_structures/
-- document_status are informational only in V1 and are not filtered on, so
-- they don't need one. electricity_available/road_access are booleans with
-- only three possible states (true/false/null) — a btree index gives the
-- planner little to work with there either way, and they're not being
-- indexed per the approved plan.
-- ---------------------------------------------------------------------------

create index if not exists idx_listings_crop_type on public.listings (crop_type);
create index if not exists idx_listings_water_source on public.listings (water_source);
