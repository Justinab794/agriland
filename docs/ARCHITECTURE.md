# Architecture

## Stack

- **Framework:** Next.js (App Router), TypeScript, strict mode.
- **Styling:** Tailwind CSS v4 (CSS-first config via `@theme` in
  `src/app/globals.css` — there is no `tailwind.config.ts`).
- **UI components:** shadcn/ui, generated into `src/components/ui/`, built on
  [Base UI](https://base-ui.com) primitives (`@base-ui/react`) rather than
  Radix. Configured via `components.json`.
- **Backend:** Supabase — Postgres, Auth, and Storage. Project `agriland-india`,
  Mumbai region. No other Supabase project may be used.
- **Hosting:** Vercel. GitHub for source control.

## Why App Router + Server Components

Land listings are public, SEO-relevant content (buyers need to find them via
search engines, not just in-app search). Server Components let listing pages
be rendered on the server with direct, secure data access, while interactive
pieces (filters, forms) opt into Client Components individually. Default to
Server Components; add `"use client"` only where interactivity requires it.

## Directory layout

```
src/
  app/                   Routes, layouts, route-level metadata, global CSS
  components/
    ui/                  shadcn/ui primitives — generated, avoid hand-editing
                          beyond what `npx shadcn add` produces
    layout/              Header, footer, and page-width Container used across routes
  config/
    site.ts               Brand name/tagline/description/URL — the single
                           source of truth other code should import from
  lib/
    env.ts                 Typed, validated environment-variable access
    utils.ts                Shared helpers (`cn`, and future generic utilities)
    supabase/
      client.ts             Supabase client for Client Components (browser)
      server.ts              Supabase client for Server Components/Actions/
                              Route Handlers (cookie-based session)
docs/                     This documentation set
```

As features are added, prefer colocating route-specific, non-reusable code
inside its route segment (e.g. `app/listings/[id]/_components/`) over
growing the shared `components/` tree indefinitely. Promote something to
`src/components/` only once a second route needs it.

## Server/client boundary

- `src/lib/supabase/server.ts` — for Server Components, Server Actions, and
  Route Handlers. Reads/writes auth cookies via `next/headers`. This is where
  privileged reads should happen.
- `src/lib/supabase/client.ts` — for Client Components that need a live
  connection (e.g. realtime, client-side auth state). Never pass a service
  role key to this client — it runs in the browser.
- A server-only Supabase client using `SUPABASE_SERVICE_ROLE_KEY` (for
  operations that must bypass Row Level Security) does not exist yet. When
  it's needed, add it under `src/lib/supabase/` as a clearly-named,
  server-only module, and never import it from a Client Component.

## Environment variables

`src/lib/env.ts` is the single place environment variables are read from
application code:

- `publicEnv` — safe for browser and server, values with sensible defaults.
- `getSupabaseEnv()` — throws a clear error if Supabase public env vars are
  missing, but only when actually called (not at import time), so importing
  `lib/supabase/*` doesn't break routes that don't use Supabase yet.

Server-only secrets (e.g. `SUPABASE_SERVICE_ROLE_KEY`) should be read
directly from `process.env` inside server-only modules when that code is
written — not routed through `publicEnv`.

## Proxy (formerly "Middleware")

Next.js 16 renamed Middleware to **Proxy** (`proxy.ts` at the project root or
inside `src/`, same request/response API). No `proxy.ts` exists yet. When
auth is built, Supabase session refresh will likely need one — see the
[`@supabase/ssr` guide](https://supabase.com/docs/guides/auth/server-side)
for the standard pattern before adding it.

## Conventions

- Centralize brand copy in `src/config/site.ts`; don't hardcode "AgriLand" or
  the tagline in components.
- Reuse `src/components/ui/*` and `src/components/layout/*` before adding new
  one-off components.
- Use the `@/*` import alias (maps to `src/*`) instead of relative
  `../../..` paths.
- Database schema changes go through Supabase migrations (see
  `docs/DATABASE.md`), never manual production edits.
