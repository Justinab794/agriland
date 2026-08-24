import { Container } from "@/components/layout/container";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Route-level loading UI for `/listings/[slug]` (the mock-data listing
 * detail page — Phase 3B-10, perf batch 3). Pure presentational
 * placeholder — no data access. Mirrors the real page's two-column
 * `grid-cols-[1fr_340px]` layout (desktop) — gallery, title/location/price,
 * description, and a features grid on the left; a simple card in place of
 * the sticky `ListingDetailActions` sidebar.
 *
 * Safe to add: `page.tsx` calls `notFound()` for a missing slug (unaffected
 * by this — see the `loading.js` docs on streamed 404s), never
 * `redirect()`. `getAuthUser()` there only toggles conditional rendering.
 */
export default function Loading() {
  return (
    <main className="flex-1 pb-24 lg:pb-12">
      <Container className="py-8">
        <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
          <div className="flex flex-col gap-6">
            <Skeleton className="aspect-video w-full rounded-xl" />

            <div className="flex flex-col gap-3">
              <div className="flex gap-2">
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-5 w-24 rounded-full" />
              </div>
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <div className="flex items-center gap-4">
                <Skeleton className="h-6 w-28" />
                <Skeleton className="h-4 w-20" />
              </div>
            </div>

            <div className="flex flex-col gap-2 border-t border-border/80 pt-6">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>

            <div className="flex flex-col gap-3 border-t border-border/80 pt-6">
              <Skeleton className="h-5 w-32" />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} className="h-10 w-full rounded-lg" />
                ))}
              </div>
            </div>
          </div>

          <Skeleton className="h-64 w-full rounded-xl lg:sticky lg:top-24" />
        </div>
      </Container>
    </main>
  );
}
