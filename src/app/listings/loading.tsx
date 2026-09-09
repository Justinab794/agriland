import { Container } from "@/components/layout/container";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Route-level loading UI for `/listings` (Phase 3B-10; restructured in the
 * visual redesign batch to match the page's hero/search card + compact
 * controls row + card grid; card skeleton updated again in the visual
 * refinement batch to match `ListingCardMarketplace`'s dense horizontal
 * row shape — small square thumbnail + stacked text lines — at every
 * breakpoint, single column on mobile widening to two columns at `lg`.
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

        <div className="grid grid-cols-1 gap-2 sm:gap-2.5 lg:grid-cols-2 lg:gap-3">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="flex gap-2.5 rounded-lg border border-border/70 p-2 sm:gap-3 sm:p-2.5"
            >
              <Skeleton className="size-20 shrink-0 rounded-md sm:size-24" />
              <div className="flex flex-1 flex-col justify-between gap-1.5 py-0.5">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3.5 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-3 w-2/5" />
              </div>
            </div>
          ))}
        </div>
      </Container>
    </main>
  );
}
