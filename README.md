# AgriLand

**Find Land. Grow Future.**

AgriLand is an agricultural and farm land marketplace for India. Land owners
list agricultural land for sale, rent, or lease; buyers and renters search
listings and contact owners directly — no agents, no middlemen.

This repository currently contains the **foundation plus authentication**:
project structure, design system, and Supabase Auth (email/password and
Indian phone OTP). There is no listing marketplace, search, or admin
functionality yet — see [`docs/ROADMAP.md`](docs/ROADMAP.md) for what's next.

## Tech stack

- [Next.js](https://nextjs.org) (App Router) + TypeScript
- [Tailwind CSS v4](https://tailwindcss.com)
- [shadcn/ui](https://ui.shadcn.com) (built on Base UI primitives)
- [Supabase](https://supabase.com) — Postgres, Auth, Storage (Mumbai region)
- Deployed on [Vercel](https://vercel.com)

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env.local
```

Fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
from the `agriland-india` Supabase project (**Project Settings > API Keys**).
See [`docs/DATABASE.md`](docs/DATABASE.md) for details. `.env.local` is
gitignored and must never be committed.

### 3. Enable phone auth in Supabase (optional, for OTP sign-in)

Email/password auth works with just the Auth default configuration. Phone
OTP additionally needs, in the Supabase dashboard under
**Authentication > Providers**: the **Phone** provider enabled, with an SMS
provider (e.g. Twilio) configured under it. Without this, `/login` and
`/signup`'s Mobile tab will show Supabase's real "provider not configured"
error instead of silently pretending to send a code.

### 4. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command           | Purpose                              |
| ----------------- | ------------------------------------- |
| `npm run dev`      | Start the local dev server            |
| `npm run build`    | Production build                      |
| `npm run start`    | Serve a production build              |
| `npm run lint`     | Lint with ESLint                      |
| `npx tsc --noEmit` | Type-check without emitting output    |

## Project structure

```
src/
  app/                 App Router routes, layouts, global styles
    login/, signup/, account/  Auth pages
  components/
    ui/                shadcn/ui primitives (button, card, badge, ...)
    layout/             Site-wide layout pieces (header, footer, container)
    auth/                Auth UI (tabs, email/phone forms, sign-out button)
  config/
    site.ts             Brand name, tagline, description, canonical URL
  lib/
    env.ts               Centralized, validated environment-variable access
    utils.ts             Shared helpers (e.g. `cn` for class merging)
    supabase/
      client.ts          Supabase client for Client Components
      server.ts           Supabase client for Server Components/Actions
      middleware.ts        Session-refresh helper used by src/proxy.ts
      auth.ts              Cached current-user lookup
    auth/
      actions.ts           Server Actions for sign up/in, OTP, sign out
      validation.ts         Input validation
  proxy.ts             Refreshes the Supabase session cookie every request
docs/                    Product, architecture, database, design, and roadmap docs
```

## Documentation

- [`docs/PRODUCT.md`](docs/PRODUCT.md) — what AgriLand is and who it's for
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — system design and conventions
- [`docs/DATABASE.md`](docs/DATABASE.md) — planned Supabase schema
- [`docs/DESIGN.md`](docs/DESIGN.md) — visual identity and design tokens
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — what's built, what's next, what's out of scope
- [`CLAUDE.md`](CLAUDE.md) — permanent development rules for this project

## Deployment

Not yet deployed. This foundation has not been pushed to Vercel; see
`docs/ROADMAP.md` for deployment plans.
 
