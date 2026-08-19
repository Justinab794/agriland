# Design

## Direction

AgriLand should read as a serious Indian agricultural property marketplace,
not a generic real-estate template or an AI-generated-looking landing page.

**Aim for:** modern, professional, clean, trustworthy, mobile-first, a green
and natural visual identity, generous spacing, subtle borders, professional
cards.

**Avoid:** excessive gradients, excessive animation, visual clutter, huge
unnecessary hero sections, fake statistics, unnecessary dashboards.

## Brand

- **Name:** AgriLand
- **Tagline:** "Find Land. Grow Future."
- Brand copy lives in `src/config/site.ts` — update it there, not inline in
  components.

## Design tokens

Tokens are defined as CSS custom properties in `src/app/globals.css`
(`:root` for light mode, `.dark` for dark mode) and mapped into Tailwind's
`@theme inline` block, so components consume them as ordinary Tailwind
classes (`bg-primary`, `text-muted-foreground`, `border-border`, etc.) — never
hardcode hex/oklch colors in a component.

- **Primary (`--primary`)** — a deep agricultural green (`oklch(0.527 0.154
  150.069)`, close to Tailwind's `green-700`). Used for primary actions and
  brand accents. Kept deliberately deep rather than bright, for a
  trustworthy, professional tone over a playful one.
- **Background / muted / border** — warm "stone" neutrals rather than cool
  gray, for an earthier, less generic-SaaS feel.
- **Secondary / accent** — soft green tints, for badges, hovers, and subtle
  emphasis without competing with primary.
- Full light/dark values are in `globals.css`; both are maintained so the
  system respects OS-level dark mode out of the box.

## Typography

- **Font:** Geist Sans (via `next/font/google`), loaded in
  `src/app/layout.tsx`. One family for both body and headings — weight and
  size carry the hierarchy instead of mixing typefaces.
- **Monospace:** Geist Mono, reserved for code/data-like content (not used on
  the current homepage).

## Components

- Built on [shadcn/ui](https://ui.shadcn.com) (Base UI primitives), generated
  into `src/components/ui/`. Add new primitives with `npx shadcn@latest add
  <name>` rather than hand-rolling equivalents.
- Shared layout pieces (`SiteHeader`, `SiteFooter`, `Container`) live in
  `src/components/layout/` and should wrap every route so header/footer/width
  stay consistent.
- Cards use a subtle `ring-1 ring-foreground/10` instead of a heavy drop
  shadow — "professional card," not "floating panel."

## Imagery

No photography or illustration assets exist yet. The current homepage uses
`lucide-react` icons (`Sprout`, `MapPinned`, `Handshake`) inside soft
`bg-primary/10` tiles instead of stock/AI-generated photography, to avoid a
generic look until real agricultural photography is available. Prefer real,
licensed agricultural photography over stock or AI-generated images when
imagery is added.

## Responsiveness

Mobile-first by default: base Tailwind classes target small screens, with
`sm:`/`md:`/`lg:` modifiers layering on larger-screen treatment. Every new
screen must be checked at a mobile viewport before being considered done, not
just at desktop width — most of AgriLand's Facebook-audience users will
arrive on mobile.

## Motion

Kept minimal and functional (hover/focus transitions on interactive
elements) rather than decorative. No large hero animations, autoplay
carousels, or scroll-triggered effects.
