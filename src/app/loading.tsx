import { Container } from "@/components/layout/container";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Route-level loading UI for `/` (Phase 3B-10, perf batch 3). Pure
 * presentational placeholder — no data access, no auth check. Only covers
 * this page's own above-the-fold content (search bar, category shortcuts,
 * the featured-listings section); `SiteHeader`/`SiteFooter` already render
 * immediately regardless, since they live in the persistent root layout
 * (Phase 3B-8), not this page. Lower marketing sections (rates, why-us,
 * CTA) are deliberately left out of the skeleton — they're below the fold
 * on first paint, and a full-page skeleton would contradict the "keep it
 * lightweight" goal here.
 *
 * Safe to add: `page.tsx` never calls `redirect()` — `getAuthUser()` there
 * only toggles conditional rendering (isAuthenticated), so there is no
 * auth-redirect-vs-streaming interaction to worry about (see the
 * `/my-listings` incident this was checked against).
 */
export default function Loading() {
  return (
    <main className="flex-1">
      <section className="bg-primary/5 py-3 sm:py-6">
        <Container className="flex flex-col gap-3 sm:gap-5">
          <Skeleton className="h-11 w-full rounded-xl sm:h-12" />
          <div className="flex gap-2 sm:grid sm:grid-cols-4 sm:gap-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-[68px] w-20 shrink-0 rounded-xl sm:h-20 sm:w-auto" />
            ))}
          </div>
        </Container>
      </section>

      <section className="py-4 sm:py-8">
        <Container className="flex flex-col gap-3 sm:gap-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col gap-2">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-32" />
            </div>
            <Skeleton className="h-8 w-20 rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 lg:gap-6">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="flex flex-col gap-2">
                <Skeleton className="aspect-[4/3] w-full rounded-xl" />
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        </Container>
      </section>
    </main>
  );
}
