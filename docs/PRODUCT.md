# Product

## What AgriLand is

AgriLand is a marketplace for agricultural land in India. It connects two
sides:

- **Land owners**, who list agricultural land for **sale, rent, or lease**.
- **Buyers and renters**, who search listings and **contact owners directly**.

There are no agents, no intermediaries, and (in V1) no payments — AgriLand's
job is discovery and connection, not transaction processing. In-app
messaging between buyers and owners is an approved Phase 3 capability (see
below); as of Phase 3B-2 only its database/server foundation exists, with no
messaging UI shipped yet.

## Where AgriLand's users come from

The business already runs a Facebook page with roughly 40–50K followers.
AgriLand's initial growth strategy is to migrate that audience from Facebook
posts (informal, unsearchable, ephemeral) to a proper marketplace where
listings are structured, searchable, and permanent. Keep this in mind for
onboarding flows: many early users will be non-technical landowners used to
posting a photo and a phone number on Facebook, not filling out a structured
web form.

## Core product decisions (V1)

These are deliberate, not oversights:

- **No manual approval or verification.** A valid submitted listing is
  publicly visible immediately. This keeps the product simple and fast for
  landowners, at the cost of not pre-screening content. Abuse is handled
  reactively (see below), not preventively.
- **Admin moderation exists, but only reactively.** Admins can remove a
  listing or suspend a user after the fact. There is no pre-publication
  review queue.
- **No payments in V1.** AgriLand does not process transactions. Buyers and
  sellers negotiate and transact off-platform.
- **Direct contact, plus optional in-app messaging.** Contact primarily
  happens through the contact details the owner provides on their listing
  (phone, etc.). In-app messaging (buyer/owner conversations scoped to a
  listing) is an approved Phase 3 capability, currently backend/domain-only
  (see `ROADMAP.md`) — no messaging UI exists yet.
- **No AI valuation or land scoring in V1.** AgriLand does not tell users
  what land is worth or rank land quality.
- **No mobile app in V1.** The web app must be fully usable on mobile
  browsers instead.

## Primary user journeys (current scope)

1. **Land owner lists land.** Owner creates an account, submits land details
   (location, size, price, type of deal — sale/rent/lease, photos, contact
   info), and the listing goes live immediately.
2. **Buyer/renter searches.** Visitor browses or filters listings (by
   location, price, size, deal type) without needing an account.
3. **Buyer/renter contacts owner.** Visitor views a listing's contact details
   and reaches out directly, outside the platform.
4. **Admin moderates reactively.** If a listing or user violates policy, an
   admin can remove the listing or suspend the account.

None of these journeys are built yet — this document describes the target,
not the current state. See `ROADMAP.md` for what exists today.

## Explicitly out of scope for now

Do not build these without an explicit decision to add them to the roadmap:

- Payments or escrow
- In-app messaging UI (the database/server foundation is approved and built
  as of Phase 3B-2 — see `ROADMAP.md` — but no UI, route, or navigation
  entry point exists yet)
- AI-driven land valuation
- Land quality/investment scoring
- Native mobile apps
- Admin approval gating on listing publication
