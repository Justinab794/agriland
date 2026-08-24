import { Container } from "@/components/layout/container";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Route-level loading UI for `/listings` (Phase 3B-10, perf batch 3). Pure
 * presentational placeholder — no data access. Mirrors the real page's
 * structure: heading row, filter controls row, a desktop-only filter
 * sidebar (`hidden lg:flex`, matching `FilterSidebar`'s own breakpoint),
 * and the `grid-cols-2 lg:grid-cols-3` card grid `ListingGrid` renders.
 *
 * Safe to add: `page.tsx` never calls `redirect()` — `getAuthUser()` there
 * only toggles conditional rendering (isAuthenticated), same as `/`.
 */
export default function Loading() {
  return (
    <main className="flex-1 py-8 sm:py-10">
      <Container className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-72" />
          <Skeleton className="h-4 w-40" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Skeleton className="h-8 w-24 rounded-lg lg:hidden" />
          <Skeleton className="h-8 w-32 rounded-lg" />
        </div>

        <div className="flex flex-col gap-6 lg:flex-row">
          <div className="hidden w-full max-w-[280px] shrink-0 flex-col gap-4 rounded-xl border border-border/80 p-5 lg:flex">
            <Skeleton className="h-5 w-16" />
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex flex-col gap-1.5">
                <Skeleton className="h-3.5 w-20" />
                <Skeleton className="h-9 w-full rounded-lg" />
              </div>
            ))}
          </div>

          <div className="flex-1">
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 lg:gap-6">
              {Array.from({ length: 9 }).map((_, index) => (
                <div key={index} className="flex flex-col gap-2">
                  <Skeleton className="aspect-[4/3] w-full rounded-xl" />
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </Container>
    </main>
  );
}
