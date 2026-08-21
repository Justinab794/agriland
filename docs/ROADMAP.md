# Roadmap

## Done — Foundation

- Next.js (App Router) + TypeScript project, strict mode, ESLint configured.
- Tailwind CSS v4 with an AgriLand-specific green/stone theme (light + dark).
- shadcn/ui initialized; core primitives added (`button`, `card`, `badge`,
  `separator`, `input`, `label`).
- Base folder structure: `components/ui`, `components/layout`, `config`,
  `lib`, `lib/supabase`.
- Environment-variable handling (`src/lib/env.ts`, `.env.example`), no
  secrets committed.
- Placeholder homepage establishing the visual direction (header, hero,
  three value-prop cards, footer).
- Documentation set (`docs/`, `README.md`, `CLAUDE.md`).

## Done — Authentication

- Connected to the real `agriland-india` Supabase project via
  `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- Supabase Auth: email + password, and Indian phone number + SMS OTP.
  `/login` and `/signup` with an Email/Mobile tab switcher; `/account` is a
  protected placeholder page; header shows Login/Sign up or Account/Sign out.
- Session refresh via `src/proxy.ts`; route protection via `getAuthUser()` in
  the page itself (see `docs/ARCHITECTURE.md`).
- **Still required in the Supabase dashboard, not code:** enable the Phone
  provider and configure an SMS provider (e.g. Twilio) under Authentication →
  Providers for phone OTP to actually send messages. Until that's done,
  `sendPhoneOtp` will return Supabase's real configuration error rather than
  a fabricated success.
- **No `profiles` table yet** — `auth.users` is the only place user data
  lives right now. Still no `public` schema tables (see `docs/DATABASE.md`).

## Done — Database schema (Phase 2A)

- `listings` and `listing_images` tables live in the real `agriland-india`
  project, with RLS policies; migration at
  `supabase/migrations/20260820120000_create_listings_and_listing_images.sql`
  (see `docs/DATABASE.md` for the full schema and policy list).
- `profiles`, `saved_listings`, `enquiries`, `reports` remain undesigned.
- The marketplace UI (homepage, search, `/listings`) still reads
  `MOCK_LISTINGS` — real listings are not surfaced there yet (see Phase 2B).

## Done — "List Your Land" listing creation (Phase 2B)

- `/list-your-land`: authenticated form (deal type, land type, title,
  location, acreage, price + unit, description, up to 8 photos) that creates
  a real row in `public.listings` (`status = 'published'`, no approval gate —
  see `CLAUDE.md`) with photos uploaded to the `listing-images` Storage
  bucket (`supabase/migrations/20260821000000_create_listing_images_storage_bucket.sql`)
  and registered in `public.listing_images`.
- Gated by the existing `AuthModalProvider`/`useRequireAuth` mechanism from
  every entry point (desktop nav, mobile hamburger menu, mobile bottom nav) —
  no second auth system.
- A real listing opens at `/listings/view/[id]` — a separate, simpler page
  from the mock-data `/listings/[slug]` experience, since real listings have
  no owner contact info or amenity flags yet (no `profiles` table, no
  amenities columns — see `docs/DATABASE.md`).
- `/account` gained a "My Listings" section (status + link to each listing).
- The homepage/search/`/listings` still show only `MOCK_LISTINGS` — real
  listings are reachable by direct link (from "My Listings" or the
  post-publish "View Listing" button) but not yet surfaced in the public
  marketplace browse/search experience. That's the next step.

## Done — Messaging database foundation (Phase 3B-2)

- `public.conversations` and `public.messages` tables live in the real
  `agriland-india` project, with RLS policies; migration at
  `supabase/migrations/20260821220000_create_conversations_and_messages.sql`.
- Server-side domain layer at `src/lib/messaging/` (`types.ts`, `queries.ts`,
  `actions.ts`, `action-state.ts`), following the same conventions as
  `src/lib/reports/` and `src/lib/listings/`.
- Backend/domain only — **no messaging UI, no `/messages` route, and no
  navigation entry point exist yet.** The existing `public.enquiries`
  one-shot lead-record system and "Contact Owner" UI are untouched and
  remain the only way a buyer reaches an owner today.
- No Supabase Realtime — messages are fetched on demand, not pushed live.
- Next step: build the messaging UI and wire it into `/account`, the header,
  and the mobile bottom nav (not yet started).

## Next (not started — do not build without explicit go-ahead)

Roughly in dependency order:

1. **Surface real listings in the public marketplace** — merge real
   `published` listings into the homepage/search/`/listings` results
   alongside (or instead of) `MOCK_LISTINGS`, and extend the rich
   `/listings/[slug]` detail experience (owner contact, amenities) once a
   `profiles` table exists — see `docs/DATABASE.md`.
2. **`profiles`, `saved_listings`, `enquiries`, `reports`** — design with RLS
   policies (see `docs/DATABASE.md`).
3. **Admin capability** — remove a listing, suspend a user. Reactive, not a
   pre-publication review queue.
4. **Deployment** — connect the GitHub repo to Vercel, configure environment
   variables in the Vercel project, first production deploy.

## Explicitly out of scope (do not build without a decision to add it here)

- Payments / escrow
- In-app messaging UI (database/server foundation is done — see "Done —
  Messaging database foundation (Phase 3B-2)" above — but the UI itself is
  not built)
- AI-driven land valuation
- Land quality/investment scoring
- Native mobile app
- Admin approval gating before a listing goes live
