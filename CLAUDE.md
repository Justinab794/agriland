@AGENTS.md

# AgriLand — Development Rules

AgriLand is an agricultural and farm land marketplace for India. Land owners
list agricultural land for sale, rent, or lease; buyers and renters search
listings and contact owners directly. See `docs/PRODUCT.md` for the full
product context and `docs/ROADMAP.md` for what's in and out of scope right now.

## Non-negotiable product decisions (V1)

- Listings do **not** require manual admin approval or verification. A valid
  submitted listing becomes publicly visible immediately.
- Admins must still be able to remove a listing or suspend a user — build
  with that future capability in mind (e.g. status columns), but don't build
  the admin panel until asked.
- No payments, no AI valuation, no land scoring, no mobile app in V1. Do not
  add these speculatively.
- In-app messaging (buyer/owner conversations) is an approved Phase 3
  capability. As of Phase 3B-2 only the database schema, RLS policies, and
  server-side domain layer (`src/lib/messaging/`) exist — there is no
  messaging UI, no `/messages` route, and no navigation entry point yet. The
  existing one-shot enquiries system (`src/lib/listings/` enquiries, the
  "Contact Owner" form) remains fully in place and is not replaced by this.

## Working on this codebase

- Read the existing project structure before making changes.
- Never rewrite working functionality unnecessarily.
- Never remove functionality simply to fix an unrelated problem.
- Before changing architecture, explain why the change is necessary.
- Prefer small, focused changes. Don't modify unrelated code while solving a
  problem.
- Don't add features, abstractions, or libraries beyond what the current task
  and `docs/ROADMAP.md` call for. Do not add features outside the current
  roadmap without asking first.

## Code quality

- Keep production code typed. Avoid `any`; avoid unjustified `unknown` casts.
- Do not silence TypeScript or ESLint errors without a justified, commented
  reason — fix the root cause instead.
- Validate user input at trust boundaries (form submissions, route handlers,
  server actions) — not everywhere, just where untrusted data enters.
- Do not introduce mock functionality into production code paths. It's fine
  in tests.
- After meaningful changes, run `npm run lint`, `npx tsc --noEmit`, and
  `npm run build` and fix what breaks.

## Security

- Security is a requirement, not an optional feature.
- Never expose server secrets (e.g. `SUPABASE_SERVICE_ROLE_KEY`) to the
  browser. Only `NEXT_PUBLIC_*` variables may be read from client code — see
  `src/lib/env.ts`.
- Never commit `.env*` files containing real secrets. `.env.example` documents
  required variables with empty values only.
- Prefer Supabase Row Level Security over trusting client-supplied identifiers.

## Database

- Supabase (Postgres) is the backend. See `docs/DATABASE.md` for planned
  schema and rationale.
- Use migrations for every schema change — never hand-edit the production
  database structure when a migration can express the same change.
- No tables exist yet; this is intentional until the schema is designed and
  approved.

## Frontend

- Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui (Base UI
  primitives under the hood — see `components.json`).
- Respect the server/client component boundary: keep data fetching and
  secret-touching code on the server; mark client components explicitly and
  keep them as small as the interactivity requires.
- Mobile responsiveness is required for every screen, not an afterthought.
- Consider accessibility for interactive elements (labels, focus states,
  semantic HTML, `aria-*` where native semantics aren't enough).
- Consider SEO for public pages (metadata, semantic headings, readable URLs).
- Reuse `src/components/ui/*` (shadcn primitives) and `src/components/layout/*`
  before creating new one-off components. Centralize copy in
  `src/config/site.ts` rather than hardcoding brand strings in components.

## Documentation

- Keep `docs/*.md` synchronized with real architectural decisions as the
  project evolves. Update them in the same change that makes them stale, not
  as a follow-up.
