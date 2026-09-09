import { Container } from "@/components/layout/container";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Route-level loading UI for `/listings` (Phase 3B-10, restructured in the
 * visual redesign batch to match the current page: a hero/search card,
 * a compact controls row — no desktop sidebar skeleton anymore, since the
 * real page no longer renders `FilterSidebar` — and a 2-column card grid.
 * Pure presentational placeholder — no data access.
 *
 * Safe to add: `page.tsx` never calls `redirect()` — `getAuthUser()` there
 * only toggles conditional rendering (isAuthenticated), same as `/`.
 */
export default function Loading() {
  return (
    <main className="flex-1 py-4 sm:py-6">
      <Container className="flex flex-col gap-4 sm:gap-5">
        <div className="flex flex-col gap-3 rounded-2xl bg-primary/5 p-3.5 ring-1 ring-primary/10 sm:gap-4 sm:p-5">
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-6 w-64" />
            <Skeleton className="h-3.5 w-72" />
          </div>
          <Skeleton className="h-11 w-full rounded-full" />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-8 w-20 rounded-lg" />
          <Skeleton className="h-8 w-28 rounded-lg" />
          <Skeleton className="h-8 w-24 rounded-lg" />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="flex flex-col gap-2 lg:flex-row lg:gap-3">
              <Skeleton className="aspect-[4/3] w-full rounded-lg lg:w-56 lg:shrink-0" />
              <div className="flex flex-1 flex-col gap-1.5 lg:justify-center">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </Container>
    </main>
  );
}
