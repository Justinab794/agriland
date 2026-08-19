# AgriLand

**Find Land. Grow Future.**

AgriLand is an agricultural and farm land marketplace for India. Land owners
list agricultural land for sale, rent, or lease; buyers and renters search
listings and contact owners directly — no agents, no middlemen.

This repository currently contains the **project foundation** only:
project structure, design system, and integration points. There is no
search, authentication, listings, or admin functionality yet — see
[`docs/ROADMAP.md`](docs/ROADMAP.md) for what's next.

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

Fill in the Supabase values from the `agriland-india` Supabase project
(**Project Settings > API**). See [`docs/DATABASE.md`](docs/DATABASE.md) for
details. `.env.local` is gitignored and must never be committed.

### 3. Run the dev server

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
  components/
    ui/                shadcn/ui primitives (button, card, badge, ...)
    layout/             Site-wide layout pieces (header, footer, container)
  config/
    site.ts             Brand name, tagline, description, canonical URL
  lib/
    env.ts               Centralized, validated environment-variable access
    utils.ts             Shared helpers (e.g. `cn` for class merging)
    supabase/
      client.ts          Supabase client for Client Components
      server.ts           Supabase client for Server Components/Actions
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
