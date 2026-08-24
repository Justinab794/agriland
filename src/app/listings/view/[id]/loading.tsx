import { Container } from "@/components/layout/container";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Route-level loading UI for `/listings/view/[id]` (Phase 3B-10, perf
 * batch 3). Pure presentational placeholder — no data access, no `params`
 * read (loading UI components don't receive any). Mirrors the real page's
 * single-column `max-w-3xl` layout: gallery (matching `ImageGallery`'s own
 * `aspect-[16/10]` main image + thumbnail row), badges/title/location/price
 * row, and a description block.
 *
 * Safe to add: `page.tsx` never calls `redirect()` — a not-found listing
 * calls `notFound()` (unaffected by this; see the `loading.js` docs on
 * streamed 404s), and `getAuthUser()` there only toggles conditional
 * rendering (isOwner/isAuthenticated).
 */
export default function Loading() {
  return (
    <main className="flex-1 py-8">
      <Container className="mx-auto flex max-w-3xl flex-col gap-6">
        <div className="flex flex-col gap-3">
          <Skeleton className="aspect-[16/10] w-full rounded-xl" />
          <div className="flex gap-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-16 w-20 shrink-0 rounded-lg" />
            ))}
          </div>
        </div>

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
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </Container>
    </main>
  );
}
