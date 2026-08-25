# Database

## Status: `listings` / `listing_images` live; real listings can be created

Both migrations have been applied to the real `agriland-india` project:

- `supabase/migrations/20260820120000_create_listings_and_listing_images.sql`
  (Phase 2A) — creates `public.listings` and `public.listing_images` with RLS.
- `supabase/migrations/20260821000000_create_listing_images_storage_bucket.sql`
  (Phase 2B) — creates the `listing-images` Storage bucket + its RLS
  policies on `storage.objects`.

`src/app/list-your-land/page.tsx` (Phase 2B) is a real, working listing-
creation flow: it inserts into `public.listings` via `createListing()` and
uploads photos to the `listing-images` bucket via `uploadListingImage()`,
registering each in `public.listing_images` via `addListingImage()` (all in
`src/lib/listings/queries.ts` / `src/lib/supabase/storage.ts`). A created
listing is viewable at `/listings/view/[id]`.

**The homepage, search, and `/listings` still read only `MOCK_LISTINGS`**
(`src/lib/listings/mock-data.ts`) — real listings are not yet merged into the
public marketplace browse/search results. That's the next step (see
`docs/ROADMAP.md`).

Supabase **Auth** is connected and in use (see `docs/ARCHITECTURE.md`) — that
means rows now exist in Supabase's own `auth.users` table as people sign up.
That's expected and is not an application table; a `profiles` table has not
been created to extend `auth.users` (still planned, not yet needed — see
below).

## Backend

- Supabase project: `agriland-india` (Mumbai region). Do not connect to or
  use any other Supabase project.
- Postgres with Row Level Security (RLS) enabled on every table.
- Schema changes must go through migrations (Supabase CLI / SQL migration
  files), never manual edits against the running database.

## `listings` (live — Phase 2A)

A piece of agricultural land posted by an owner for sale, rent, or lease.

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` primary key | `gen_random_uuid()` default |
| `owner_id` | `uuid` not null | FK → `auth.users(id)`, `on delete cascade` |
| `title` | `text` not null | 1–200 chars |
| `description` | `text` not null | defaults to `''` |
| `deal_type` | `text` not null | `sale` \| `rent` \| `lease` |
| `land_type` | `text` not null | `agricultural` \| `farmland` \| `plantation` \| `orchard` |
| `state` | `text` not null | |
| `district` | `text` not null | |
| `village` | `text` nullable | |
| `locality` | `text` nullable | finer-grained than village, e.g. a named area |
| `acreage` | `numeric(10,2)` not null | > 0 |
| `price` | `numeric(14,2)` not null | >= 0. Numeric value only — never a formatted string like `"₹95 Lakh"`. Formatting is a UI concern (`src/lib/listings/format.ts`) |
| `price_unit` | `text` not null | `total` \| `per_year` \| `per_month` \| `per_acre`, default `total` |
| `latitude` / `longitude` | `numeric` nullable | reserved for future map functionality; no geocoding integration yet |
| `status` | `text` not null | `draft` \| `pending` \| `published` \| `rejected` \| `archived`, default `draft` |
| `created_at` / `updated_at` | `timestamptz` not null | `updated_at` auto-updates via `public.set_updated_at()` trigger |

Deal types, land types, price units, and statuses are `text` + `CHECK`
constraints rather than Postgres `ENUM` types, so adding a new value later is
a plain constraint change instead of an `ALTER TYPE` migration.

`status` exists from day one so a future admin can suspend/remove a listing
without a schema change (see `CLAUDE.md`) — **V1 still has no approval gate**:
Phase 2B's listing-creation form inserts rows with `status = 'published'`
directly. `pending` and `rejected` are reserved for a future moderation flow
and are unused until then.

## `listing_images` (live — Phase 2A)

One or more photo URLs per listing, ordered by `sort_order` (the first
uploaded photo, `sort_order = 0`, is the cover image). `listing_id`
references `listings(id)` with `on delete cascade`, so removing a listing
removes its image rows. Image binaries live in Supabase Storage (see
"Storage" below); this table only stores their public URLs.

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` primary key | |
| `listing_id` | `uuid` not null | FK → `listings(id)`, `on delete cascade` |
| `image_url` | `text` not null | |
| `sort_order` | `integer` not null | default `0` |
| `created_at` | `timestamptz` not null | |

## Storage: `listing-images` bucket (live — Phase 2B)

Created by
`supabase/migrations/20260821000000_create_listing_images_storage_bucket.sql`.

- **Public bucket** (`public = true`) — listing photos are public marketing
  content once a listing is published, the same role the Unsplash
  placeholders play for mock listings. A public bucket's object URLs bypass
  RLS entirely for reads; the RLS `SELECT` policy below only matters for
  API-level reads (e.g. `.list()`).
- **`file_size_limit`**: 5 MB per object. **`allowed_mime_types`**:
  `image/jpeg`, `image/png`, `image/webp`. Enforced by Storage itself, in
  addition to the same limits checked client-side and in
  `createListingAction` (`src/lib/listings/actions.ts`).
- **Path convention**: `{ownerId}/{listingId}/{index}-{random}.{ext}` — see
  `uploadListingImage()` in `src/lib/supabase/storage.ts`. The path is
  entirely server-generated (only the file extension is taken from the
  client-supplied filename), so there's no path-traversal/injection surface.
- **RLS on `storage.objects`**, scoped to `bucket_id = 'listing-images'`:
  anyone can `SELECT`; a signed-in user can `INSERT`/`UPDATE`/`DELETE` only
  within their own top-level folder (`(storage.foldername(name))[1] =
  auth.uid()::text`). Ownership of the specific listing sub-folder is
  enforced application-side (a listing's `owner_id` is set to `auth.uid()`
  at creation, and the upload path is derived from that same listing), not
  by a second RLS check against `public.listings`.

## Storage: `avatars` bucket (live — Profile & Navigation polish batch)

Created by `supabase/migrations/20260827000000_add_profile_avatar.sql`,
which also adds `public.profiles.avatar_url` (nullable `text`, same
visibility as `display_name` — no new RLS policy on `profiles` itself, its
existing row-level policies already cover every column).

- **Public bucket** (`public = true`) — same reasoning as `listing-images`:
  a profile picture is public-facing content, not private data, and this
  avoids needing signed-URL machinery just to render an `<img>`.
- **`file_size_limit`**: 2 MB per object (smaller than listing photos).
  **`allowed_mime_types`**: `image/jpeg`, `image/png`, `image/webp`.
- **Path convention**: `{userId}/{random}.{ext}` — a single top-level
  folder per user, no listing/index nesting needed. See
  `uploadAvatarFromBrowser()` in `src/lib/supabase/storage-client.ts`.
- **RLS on `storage.objects`**, scoped to `bucket_id = 'avatars'`: anyone
  can `SELECT`; a signed-in user can `INSERT`/`UPDATE`/`DELETE` only within
  their own top-level folder — identical shape to the `listing-images`
  policies above.

## Still planned (not yet created)

- **`saved_listings`** — a user "saving"/bookmarking a listing for later
  (server-side; today's bookmarking is client-only, via localStorage — see
  `src/lib/listings/bookmarks-store.tsx`).
- **`enquiries`** — a record of a buyer/renter expressing interest in a
  listing (not a chat system — just a lightweight contact/lead record).
- **`reports`** — user-submitted reports against a listing or user, feeding
  reactive admin moderation.

Note: `profiles`, `saved_listings`, `enquiries`, and `reports` above are
already real tables in later migrations (`supabase/migrations/`) despite
this section's heading — this doc predates several phases of work and
hasn't been fully reconciled with the current schema. Treat the migrations
directory as authoritative; fixing this doc's drift beyond the avatar
addition above is out of scope for this batch.

## RLS policies (`listings` and `listing_images`)

Both tables have RLS enabled with no bypass. Ownership rule throughout: a row
is "owned" if `owner_id = auth.uid()` (`listings`) or its parent listing is
(`listing_images`, checked via an `EXISTS` join rather than duplicating
`owner_id` onto the images table).

| Who | Can do | On |
|---|---|---|
| Public (`anon` + `authenticated`) | `SELECT` | `listings` where `status = 'published'`; `listing_images` whose parent listing is `published` |
| Signed-in owner | `SELECT` | their own `listings` at any status, and images of their own listings at any status |
| Signed-in owner | `INSERT` | `listings` only with `owner_id = auth.uid()`; `listing_images` only for listings they own |
| Signed-in owner | `UPDATE` | their own `listings` (cannot reassign `owner_id`); images of their own listings |
| Signed-in owner | `DELETE` | their own `listings` (application code should prefer archiving); images of their own listings |
| Anonymous | — | cannot create, read unpublished, update, or delete anything |
| Any other authenticated user | — | cannot read, modify, or delete another owner's non-published listings or images |

No admin bypass policy exists yet — building admin moderation (`docs/ROADMAP.md`
item 4) will need a server-only Supabase client using `SUPABASE_SECRET_KEY`
(see "Environment variables" below), not a new permissive RLS policy.

## Applying a migration

Both migrations listed above have already been applied to the `agriland-india`
project (confirmed in Table Editor / Storage). For any future migration in
`supabase/migrations/`, this environment still has no Supabase CLI project
link (no project ref/access token configured) and no Docker (so no local
Postgres instance to validate against either) — applying schema to the live
project is a manual step:

1. **Supabase Dashboard → SQL Editor** — paste the migration file's contents
   and run it. Simplest option, no local tooling required.
2. **Supabase CLI** — `supabase link --project-ref <ref>` (needs the
   project's ref and an access token), then `supabase db push`. Preferred
   once the CLI is set up, since it also gives you `supabase db diff` /
   `supabase migration list` for future schema changes.

The `listings`/`listing_images` migration is idempotent-safe to re-run
(`create table if not exists`, `create index if not exists`, `drop trigger
if exists` before creating it) — but policies use plain `create policy`,
which errors if a same-named policy already exists, so don't run it twice
against a project where it already applied without checking first. The
storage-bucket migration's `insert ... on conflict (id) do nothing` is
safe to re-run for the bucket row itself, but its `create policy` statements
have the same re-run caveat.

## Design principles

- **RLS by default.** Every table gets policies before it gets data; no
  "add RLS later" tables.
- **Public listings need public read access** without authentication — RLS
  policies must allow anonymous `SELECT` on published listings, restricted by
  status.
- **Writes are scoped to ownership.** A user may only insert/update/delete
  rows they own (e.g. their own `listings`), enforced by RLS referencing
  `auth.uid()`, not just application-layer checks.
- **Soft moderation, not hard deletes where avoidable.** Prefer a status
  field over deleting rows outright, so admin actions are auditable and
  reversible — `archiveListing()` sets `status = 'archived'` rather than
  issuing a `DELETE`.
- **Secret key stays server-only.** Any operation that must bypass RLS (e.g.
  admin moderation actions) runs through a server-only Supabase client using
  `SUPABASE_SECRET_KEY`, never sent to the browser.

## Environment variables this depends on

See `.env.example`:

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` —
  public, used by `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`,
  and `src/lib/supabase/middleware.ts`.
- `SUPABASE_SECRET_KEY` — server-only, not yet used anywhere in the
  codebase. Add the server-only client that uses it when the first
  RLS-bypassing feature (e.g. admin moderation) is actually built.
