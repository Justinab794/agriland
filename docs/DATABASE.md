# Database

## Status: no tables exist yet

This document describes the **planned** schema so future work has a shared
target. Nothing here has been created in Supabase. Creating it is a separate,
deliberate task — not part of the project foundation.

## Backend

- Supabase project: `agriland-india` (Mumbai region). Do not connect to or
  use any other Supabase project.
- Postgres with Row Level Security (RLS) enabled on every table.
- Schema changes must go through migrations (Supabase CLI / SQL migration
  files), never manual edits against the running database.

## Planned entities (not yet created)

These are the entities the product will eventually need, based on the
journeys in `docs/PRODUCT.md`. Exact columns, types, and constraints will be
finalized when the schema is actually designed.

- **`profiles`** — one row per authenticated user (owners and, optionally,
  buyers who create accounts). Links to Supabase Auth's `auth.users`.
- **`listings`** — a piece of agricultural land posted by an owner: location,
  size, price, deal type (sale/rent/lease), description, status. Needs a
  `status` (or similar) column from day one so admins can suspend/remove a
  listing later without a schema change — even though V1 has no approval gate
  and publishes immediately on submission.
- **`listing_images`** — one or more images per listing, stored via Supabase
  Storage with references here.
- **`saved_listings`** — a user "saving"/bookmarking a listing for later.
- **`enquiries`** — a record of a buyer/renter expressing interest in a
  listing (not a chat system — just a lightweight contact/lead record).
- **`reports`** — user-submitted reports against a listing or user, feeding
  reactive admin moderation.

## Design principles for when this is built

- **RLS by default.** Every table gets policies before it gets data; no
  "add RLS later" tables.
- **Public listings need public read access** without authentication — RLS
  policies must allow anonymous `SELECT` on published listings, restricted by
  status.
- **Writes are scoped to ownership.** A user may only insert/update/delete
  rows they own (e.g. their own `listings`), enforced by RLS referencing
  `auth.uid()`, not just application-layer checks.
- **Soft moderation, not hard deletes where avoidable.** Prefer a status
  field (e.g. `active` / `removed` / `suspended`) over deleting rows outright,
  so admin actions are auditable and reversible.
- **Service role key stays server-only.** Any operation that must bypass RLS
  (e.g. admin moderation actions) runs through a server-only Supabase client
  using `SUPABASE_SERVICE_ROLE_KEY`, never sent to the browser.

## Environment variables this depends on

See `.env.example`:

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` — public,
  used by `src/lib/supabase/client.ts` and `src/lib/supabase/server.ts`.
- `SUPABASE_SERVICE_ROLE_KEY` — server-only, not yet used anywhere in the
  codebase. Add the server-only client that uses it when the first
  RLS-bypassing feature (e.g. admin moderation) is actually built.
