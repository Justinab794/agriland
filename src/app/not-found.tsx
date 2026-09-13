import { Home, MapPinOff, Search } from "lucide-react";
import Link from "next/link";

import { Container } from "@/components/layout/container";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Route-level 404 — Next.js renders this for any unmatched route, and it
 * also runs whenever a page calls `notFound()` (e.g. `/admin` for a
 * non-admin visitor). It renders inside the root layout, so the real
 * `SiteHeader`/`ConditionalSiteFooter` still frame it — this file only
 * supplies the page content, matching the same section/typography
 * language as `src/app/about/page.tsx` (Container, `bg-primary/5`,
 * icon-in-circle badge) rather than a one-off design.
 */
export default function NotFound() {
  return (
    <main className="flex-1">
      <section className="bg-primary/5 py-16 sm:py-24">
        <Container className="flex flex-col items-center gap-4 text-center sm:gap-5">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary sm:size-16">
            <MapPinOff className="size-6 sm:size-7" aria-hidden="true" />
          </span>

          <p className="text-sm font-semibold tracking-wide text-primary uppercase">404</p>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Page not found
          </h1>
          <p className="max-w-md text-sm text-muted-foreground sm:text-base">
            The page you&apos;re looking for doesn&apos;t exist or may have moved. Let&apos;s get you
            back on solid ground.
          </p>

          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <Link href="/" className={cn(buttonVariants({ size: "lg" }), "gap-1.5")}>
              <Home className="size-4" aria-hidden="true" />
              Back to homepage
            </Link>
            <Link
              href="/listings"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }), "gap-1.5")}
            >
              <Search className="size-4" aria-hidden="true" />
              Browse listings
            </Link>
          </div>
        </Container>
      </section>
    </main>
  );
}
