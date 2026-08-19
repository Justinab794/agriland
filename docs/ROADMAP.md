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
- Supabase client/server connection boundary prepared — **no tables created,
  no auth flow built yet.**
- Placeholder homepage establishing the visual direction (header, hero,
  three value-prop cards, footer). No real functionality behind it yet.
- Documentation set (`docs/`, `README.md`, `CLAUDE.md`).

## Next (not started — do not build without explicit go-ahead)

Roughly in dependency order:

1. **Database schema + migrations** — design and create `profiles`,
   `listings`, `listing_images`, `saved_listings`, `enquiries`, `reports`
   with RLS policies (see `docs/DATABASE.md`).
2. **Authentication** — Supabase Auth sign-up/sign-in for land owners (and
   optionally buyers), session handling, likely a `proxy.ts` for session
   refresh.
3. **Listing creation** — form for owners to submit a listing (location,
   size, price, deal type, photos via Supabase Storage, contact info).
   Publishes immediately on valid submission — no approval step.
4. **Public listing pages + search** — browse/search/filter listings by
   location, price, size, deal type; individual listing detail pages (SEO
   matters here).
5. **Admin capability** — remove a listing, suspend a user. Reactive, not a
   pre-publication review queue.
6. **Deployment** — connect the GitHub repo to Vercel, configure environment
   variables in the Vercel project, first production deploy.

## Explicitly out of scope (do not build without a decision to add it here)

- Payments / escrow
- In-app chat or messaging
- AI-driven land valuation
- Land quality/investment scoring
- Native mobile app
- Admin approval gating before a listing goes live
