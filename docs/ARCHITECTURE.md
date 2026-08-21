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
    login/, signup/       Public auth pages (redirect to /account if already signed in)
    account/               Protected page (redirects to /login if signed out)
  components/
    ui/                  shadcn/ui primitives — generated, avoid hand-editing
                          beyond what `npx shadcn add` produces
    layout/              Header, footer, and page-width Container used across routes
    auth/                 Auth UI: tabs, email/phone forms, submit button, sign-out button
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
      middleware.ts           Session-refresh helper invoked from `src/proxy.ts`
      auth.ts                 `getAuthUser()` — cached, secure current-user lookup
    auth/
      actions.ts              Server Actions: sign up, sign in, phone OTP, sign out
      state.ts                 `AuthActionState` type + initial value (kept out of
                                actions.ts — a "use server" file may only export
                                async functions, not plain objects)
      validation.ts            Input validation (Indian phone → E.164, password rules)
  proxy.ts                Refreshes the Supabase session cookie on every request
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
  connection (e.g. realtime, client-side auth state). Never pass a secret key
  to this client — it runs in the browser.
- `src/lib/supabase/auth.ts` exports `getAuthUser()`, a React `cache()`-memoized
  wrapper around `supabase.auth.getUser()` (not `getSession()` — `getUser()`
  re-validates against the Supabase Auth server, so it's safe to gate access
  with). Call this, not a fresh `createClient().auth.getUser()`, from every
  Server Component that needs to know who's signed in — it's how
  `src/app/account/page.tsx` and `SiteHeader` agree on auth state without
  duplicating the network call.
- A server-only Supabase client using `SUPABASE_SECRET_KEY` (for operations
  that must bypass Row Level Security) does not exist yet. When it's needed,
  add it under `src/lib/supabase/` as a clearly-named, server-only module,
  and never import it from a Client Component.

## Environment variables

`src/lib/env.ts` is the single place environment variables are read from
application code:

- `publicEnv` — safe for browser and server, values with sensible defaults.
- `getSupabaseEnv()` — throws a clear error if Supabase public env vars are
  missing, but only when actually called (not at import time), so importing
  `lib/supabase/*` doesn't break routes that don't use Supabase yet.

Server-only secrets (e.g. `SUPABASE_SECRET_KEY`) should be read directly from
`process.env` inside server-only modules when that code is written — not
routed through `publicEnv`.

## Proxy (formerly "Middleware")

Next.js 16 renamed Middleware to **Proxy** (`src/proxy.ts`, same
request/response API). `src/proxy.ts` runs `updateSession()` from
`src/lib/supabase/middleware.ts` on every request (excluding static assets)
to refresh the Supabase session cookie — this is the standard
[`@supabase/ssr`](https://supabase.com/docs/guides/auth/server-side) pattern.
It is optimistic plumbing only: it does not redirect or gate any route.
Route protection happens in the page itself (see `src/app/account/page.tsx`,
which calls `getAuthUser()` and redirects if there's no user) — per Next's
own authentication guide, Proxy checks should stay optimistic and cheap,
with the real authorization check close to the data.

## Authentication

- Supabase Auth, two methods: email + password, and Indian phone number +
  SMS OTP. No third-party OAuth in V1.
- Mutations (`signUpWithEmail`, `signInWithEmail`, `sendPhoneOtp`,
  `verifyPhoneOtp`, `signOutAction`) are Server Actions in
  `src/lib/auth/actions.ts`, invoked from `<form action={...}>` and driven
  with React's `useActionState`. They run server-side so cookies can be
  written directly — see the Next.js authentication guide's rationale for
  Server Actions over client-side fetch for auth.
- `signUpWithEmail` does **not** assume the user is logged in immediately
  after signup: if the Supabase project requires email confirmation,
  `data.session` comes back `null` and the action returns a
  "check your email" message instead of redirecting.
- `signUpWithEmail` sets `emailRedirectTo` to `{siteUrl}/auth/confirm`, so
  clicking the confirmation email lands on `src/app/auth/confirm/page.tsx`
  instead of the bare site root. That page reads `?code=` (success, set by
  Supabase's own hosted verify endpoint) vs. `?error_description=`
  (invalid/expired link) from `searchParams` and shows a matching state —
  it never calls `exchangeCodeForSession`, so confirming never logs the user
  in; they still go through `/login` afterward. Because Supabase validates
  `emailRedirectTo` against the project's **Redirect URLs** allow-list, this
  only works once `{siteUrl}/auth/confirm` (or a wildcard covering it, e.g.
  `{siteUrl}/**`) is added there — Authentication → URL Configuration —
  otherwise Supabase silently falls back to the Site URL.
- Phone OTP requires the Phone provider (and an SMS provider under it, e.g.
  Twilio) enabled in the Supabase dashboard — this is dashboard
  configuration, not something this codebase can turn on. If it isn't
  configured, `sendPhoneOtp` surfaces Supabase's real error message rather
  than claiming an OTP was sent.
- `src/components/auth/` holds the UI: `AuthTabs` (Email/Mobile switcher),
  `EmailAuthForm`, `PhoneAuthForm` (two-step: request OTP, then verify, with
  a resend cooldown), `SubmitButton` (shared pending/spinner state via
  `useFormStatus`), and `SignOutButton`.

## Conventions

- Centralize brand copy in `src/config/site.ts`; don't hardcode "AgriLand" or
  the tagline in components.
- Reuse `src/components/ui/*` and `src/components/layout/*` before adding new
  one-off components.
- Use the `@/*` import alias (maps to `src/*`) instead of relative
  `../../..` paths.
- Database schema changes go through Supabase migrations (see
  `docs/DATABASE.md`), never manual production edits.
