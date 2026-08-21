import Link from "next/link";

import { AgriLandLogo } from "@/components/brand/agriland-logo";
import { Container } from "@/components/layout/container";
import { siteConfig } from "@/config/site";

const FOOTER_LINK_CLASS = "text-muted-foreground transition-colors hover:text-foreground";

const MARKETPLACE_LINKS = [
  { label: "Buy Land", href: "/listings?dealType=sale" },
  { label: "Rent Land", href: "/listings?dealType=rent" },
  { label: "Lease Land", href: "/listings?dealType=lease" },
  { label: "List Your Land", href: "/list-your-land" },
];

const COMPANY_LINKS = [
  { label: "About Us", href: "/about" },
  { label: "Careers", href: "/careers" },
];

/**
 * Desktop-only link columns (`hidden md:block`) sit above the original
 * copyright/tagline row, which is untouched and still renders at every
 * breakpoint exactly as before. Mobile keeps its existing compact footer —
 * `/about`/`/careers` and the marketplace deal-type links are already
 * reachable there via the hamburger menu and bottom nav, so this isn't
 * duplicated onto the mobile layout as another block of links.
 *
 * `List Your Land` is a plain link here (not the gated `useRequireAuth`
 * flow used elsewhere) — matches how `Buy/Rent/Lease Land` already behave
 * as plain links in the desktop header nav, and `/list-your-land` itself
 * already redirects a signed-out visitor to `/login` server-side, so
 * nothing is broken by keeping this a plain, server-renderable link.
 */
export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    // Extra bottom padding on mobile so the fixed bottom nav (see
    // MobileBottomNav) never covers the last bit of footer content;
    // unnecessary at md+ where there's no bottom nav.
    <footer className="border-t border-border/80 pb-20 md:pb-0">
      <div className="hidden border-b border-border/80 bg-primary/5 md:block">
        <Container className="grid grid-cols-[1.4fr_1fr_1fr] gap-8 py-10 lg:grid-cols-[1.6fr_1fr_1fr] lg:gap-12">
          <div className="flex flex-col gap-3">
            <AgriLandLogo />
            <p className="max-w-xs text-sm text-muted-foreground">{siteConfig.tagline}</p>
          </div>

          <nav aria-label="Marketplace" className="flex flex-col gap-3">
            <h3 className="text-xs font-semibold tracking-wide text-foreground uppercase">
              Marketplace
            </h3>
            <ul className="flex flex-col gap-2.5 text-sm">
              {MARKETPLACE_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={FOOTER_LINK_CLASS}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Company" className="flex flex-col gap-3">
            <h3 className="text-xs font-semibold tracking-wide text-foreground uppercase">
              Company
            </h3>
            <ul className="flex flex-col gap-2.5 text-sm">
              {COMPANY_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={FOOTER_LINK_CLASS}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </Container>
      </div>

      <Container className="flex flex-col items-center gap-2 py-8 text-sm text-muted-foreground sm:flex-row sm:justify-between">
        <p>
          &copy; {year} {siteConfig.name}. All rights reserved.
        </p>
        <p>India&apos;s agricultural land marketplace.</p>
      </Container>
    </footer>
  );
}
